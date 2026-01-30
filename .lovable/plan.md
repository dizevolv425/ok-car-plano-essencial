
# Plano de Correção: Eliminar Veículos Fictícios

## Diagnóstico Preciso

Os logs confirmam que veículos da Webmotors com dados fictícios estão passando pela validação:

| Campo | Valor | Por que passou? |
|-------|-------|-----------------|
| `sourceUrl` | `https://www.webmotors.com.br/carros/estoque/cronos?link3` | Contém "webmotors" - válido |
| `imageUrl` | `https://example.com/image3.jpg` | Regex detecta `.jpg` - válido |

### Problemas Específicos

1. **URLs de página genéricas**: `?link1`, `?link2`, `?link3` são inventadas pelo LLM
2. **Imagens example.com**: Passam porque têm extensão `.jpg`
3. **Falta verificação cruzada**: Se a imagem é fake, o anúncio provavelmente também é

---

## Correções Propostas

### Arquivo: `supabase/functions/search-vehicles/index.ts`

### Correção 1: Melhorar `isValidUrl()` para detectar URLs genéricas

Adicionar padrões que detectem URLs fabricadas pelo LLM:

```typescript
function isValidUrl(url: string | undefined): boolean {
  if (!url || url === '#' || url === '') return false;
  
  // URLs fictícias conhecidas geradas pelo LLM
  const fakePatterns = [
    'example.com',
    'example.org',
    'placeholder',
    'lorem',
    'test.com',
    'fake',
    'sample',
    'listing1',
    'listing2',
    'listing3',
    'dummy',
    'mock',
    // NOVOS padrões para URLs genéricas
    '?link1',
    '?link2', 
    '?link3',
    '?link4',
    '?link5',
    '/link1',
    '/link2',
    '/link3',
  ];
  
  const urlLower = url.toLowerCase();
  if (fakePatterns.some(pattern => urlLower.includes(pattern))) {
    return false;
  }
  
  // Verificar se URL parece ser de anúncio específico
  // URLs reais têm IDs numéricos ou slugs únicos
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;
    const search = urlObj.search;
    
    // URLs genéricas de busca (sem ID de anúncio) são inválidas
    // Ex: /carros/estoque/cronos sem parâmetros específicos
    if (pathname.includes('/estoque/') && !search.includes('=')) {
      // Webmotors precisa de parâmetros específicos
      return false;
    }
    
    // Para OLX, verificar se tem ID (/vi/NUMERO)
    if (urlObj.hostname.includes('olx') && !pathname.match(/\/vi\/\d+/)) {
      return false;
    }
    
    // Verificar domínios válidos
    const validDomains = ['icarros', 'webmotors', 'olx', 'mercadolivre', 'kavak', 'seminovos'];
    return validDomains.some(d => urlObj.hostname.includes(d));
  } catch {
    return false;
  }
}
```

### Correção 2: Validar imagem TAMBÉM com `isValidUrl` 

A imagem também precisa vir de CDNs conhecidas, não de `example.com`:

```typescript
function isValidImageUrl(url: string | undefined): boolean {
  if (!url) return false;
  if (url === '/placeholder.svg') return false;
  if (!url.startsWith('http')) return false;
  
  const urlLower = url.toLowerCase();
  
  // Rejeitar placeholders e ícones
  if (urlLower.includes('placeholder') || urlLower.includes('default') || urlLower.includes('icon')) {
    return false;
  }
  
  // Rejeitar domínios fake mesmo que tenham extensão de imagem
  const fakeDomains = ['example.com', 'example.org', 'test.com', 'fake.com', 'placeholder.com'];
  if (fakeDomains.some(d => urlLower.includes(d))) {
    return false;
  }
  
  // Verificar se é CDN de imagem conhecida de marketplaces
  const validImageCDNs = [
    'olxcdn', 'olx.com.br',
    'webmotors', 
    'mlstatic', // Mercado Livre
    'icarros',
    'kavak',
    'seminovos',
    'cloudinary',
    'amazonaws',
    'imgix'
  ];
  
  const hasValidCDN = validImageCDNs.some(cdn => urlLower.includes(cdn));
  
  // Se não é de CDN conhecida, pelo menos deve ter extensão de imagem
  const hasImageExtension = /\.(jpg|jpeg|png|webp|gif)/i.test(url);
  
  // Precisa ter CDN válida OU extensão válida (mas não example.com)
  return hasValidCDN || (hasImageExtension && !fakeDomains.some(d => urlLower.includes(d)));
}
```

### Correção 3: Adicionar validação de imagem em `isValidVehicleListing`

Listagens sem imagem válida são mais propensas a serem fictícias:

```typescript
function isValidVehicleListing(...): boolean {
  // ... validações existentes ...
  
  // 6. NOVA VALIDAÇÃO: Se a imagem parece fictícia, o anúncio provavelmente também é
  if (listing.imageUrl) {
    const imgLower = listing.imageUrl.toLowerCase();
    const fakeImagePatterns = ['example.com', 'example.org', 'test.com', 'fake'];
    if (fakeImagePatterns.some(p => imgLower.includes(p))) {
      console.log(`Rejeitado: Imagem fictícia detectada - ${listing.title}`);
      return false;
    }
  }
  
  return true;
}
```

### Correção 4: Filtrar novamente na transformação final

Mesmo que passe nas validações iniciais, filtrar na saída:

```typescript
// No mapeamento final de vehicles (linha 564-614)
const vehicles = uniqueListings
  .filter(listing => {
    // Filtro final de segurança
    const imgUrl = listing.imageUrl?.toLowerCase() || '';
    const srcUrl = listing.directUrl?.toLowerCase() || '';
    
    // Rejeitar se imagem é de domínio fake
    if (imgUrl.includes('example.com') || imgUrl.includes('test.com')) {
      console.log(`Filtro final: Removendo ${listing.title} - imagem fictícia`);
      return false;
    }
    
    // Rejeitar URLs com padrões genéricos
    if (srcUrl.includes('?link') || srcUrl.includes('/link')) {
      console.log(`Filtro final: Removendo ${listing.title} - URL genérica`);
      return false;
    }
    
    return true;
  })
  .map(listing => { ... });
```

---

## Resumo das Alterações

| Arquivo | Mudança |
|---------|---------|
| `supabase/functions/search-vehicles/index.ts` | Melhorar `isValidUrl` para detectar `?link1`, `?link2` |
| `supabase/functions/search-vehicles/index.ts` | Adicionar `isValidImageUrl` para rejeitar `example.com` |
| `supabase/functions/search-vehicles/index.ts` | Validar imagem em `isValidVehicleListing` |
| `supabase/functions/search-vehicles/index.ts` | Filtro de segurança final antes de retornar |

---

## Resultado Esperado

| Antes | Depois |
|-------|--------|
| 3 veículos Webmotors fictícios | 0 veículos fictícios |
| `example.com/image.jpg` aceito | Rejeitado na validação |
| URLs `?link1` aceitas | Rejeitadas como genéricas |
| 19 resultados (com lixo) | Apenas resultados reais |
