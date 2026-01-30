
# Plano de Correção: Busca de Veículos com Dados Reais

## Problemas Diagnosticados nos Logs

### 1. Parser de Preço Incorreto
Os preços estão sendo parseados incorretamente:
- `"R$ 16.200,00"` vira `1620000` (inclui centavos)
- O limite de 2.000.000 rejeita esses valores
- Na exibição, `1620000` aparece como `R$ 1.620.000`

### 2. Validação de Preço Muito Restritiva
O filtro rejeita preços acima de R$ 2.000.000, mas os preços parseados incluem centavos multiplicados, então:
- `R$ 108.900,00` → `10890000` → Rejeitado (> 2M)
- `R$ 16.200,00` → `1620000` → Rejeitado em alguns casos

### 3. Imagens Não Extraídas
O Firecrawl não está retornando as imagens corretamente - o prompt precisa ser mais específico.

### 4. Plataformas com Erro/Timeout
- OLX: HTTP 408 (timeout)
- Webmotors, Mercado Livre, Kavak: 0 resultados

---

## Solucao Tecnica

### Arquivo: `supabase/functions/search-vehicles/index.ts`

### Correção 1: Função `parsePrice` - Tratar Centavos

```typescript
function parsePrice(priceStr: string | number): number {
  if (typeof priceStr === 'number') {
    // Se for número maior que 1M, provavelmente está em centavos
    if (priceStr > 10000000) {
      return Math.round(priceStr / 100);
    }
    return priceStr;
  }
  
  // Remover "R$" e espaços
  let cleaned = priceStr.replace(/R\$\s*/gi, '').trim();
  
  // Detectar formato brasileiro: 16.200,00 ou 16200,00
  // O último separador antes de 2 dígitos finais é decimal
  const brMatch = cleaned.match(/^([\d.]+),(\d{2})$/);
  if (brMatch) {
    // Formato brasileiro: 16.200,00 → 16200.00
    const intPart = brMatch[1].replace(/\./g, '');
    return parseInt(intPart, 10);
  }
  
  // Se não tem vírgula, apenas remover pontos e parsear
  const noSeparators = cleaned.replace(/[^\d]/g, '');
  let value = parseInt(noSeparators, 10) || 0;
  
  // Se valor parecer muito alto (acima de 10M), dividir por 100
  if (value > 10000000) {
    value = Math.round(value / 100);
  }
  
  return value;
}
```

### Correção 2: Ajustar Limites de Validação

```typescript
// Na função isValidVehicleListing
// 4. Validar preço - ajustar limites
const price = parsePrice(listing.price || '0');
if (price < 5000 || price > 5000000) {  // Aumentar para 5M
  console.log(`Rejeitado: Preço inválido (${price}) - ${listing.title}`);
  return false;
}
```

### Correção 3: Melhorar Prompt de Extração para Imagens

```typescript
prompt: `Extract all vehicle listings from this page. For each listing extract:
- title: the complete vehicle name (brand + model + version)
- price: the price as shown (e.g., "R$ 89.900" or "89900")
- mileage: kilometers driven (e.g., "45.000 km")
- year: vehicle year (e.g., "2020" or "2019/2020")
- location: city/region (e.g., "São Paulo - SP")
- imageUrl: the MAIN vehicle photo URL (must start with https:// and be a real image URL, not a placeholder or icon)
- directUrl: the full URL link to this specific listing page

IMPORTANT:
- Only extract REAL listings visible on the page
- imageUrl must be the actual vehicle photo, not site logos or icons
- directUrl must be the real link to the listing, not example.com
- Focus on ${brand} ${model} vehicles`
```

### Correção 4: Aumentar Timeout e Adicionar Retry

```typescript
async function scrapeFromPlatform(
  platform: string,
  apiKey: string,
  brand: string,
  model: string,
  filters: { yearMin?: number; yearMax?: number; priceMin?: number; priceMax?: number }
): Promise<ScrapeResult> {
  const maxRetries = 2;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const url = buildPlatformUrl(platform, brand, model);
      
      const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          url,
          formats: ['extract'],
          extract: {
            schema: { ... },
            prompt: `...melhorado...`,
          },
          timeout: 45000,  // Aumentar para 45s
          waitFor: 3000,   // Esperar 3s para JS carregar
        }),
      });

      if (!response.ok) {
        if (response.status === 408 && attempt < maxRetries) {
          console.log(`Retry ${attempt + 1} for ${platform}...`);
          continue;
        }
        console.error(`Firecrawl error for ${platform}: ${response.status}`);
        return { listings: [], error: `HTTP ${response.status}` };
      }

      const data = await response.json();
      const listings = data?.data?.extract?.listings || [];
      
      return { listings };
    } catch (error) {
      if (attempt < maxRetries) continue;
      console.error(`Error scraping ${platform}:`, error);
      return { listings: [], error: String(error) };
    }
  }
  
  return { listings: [], error: 'Max retries exceeded' };
}
```

### Correção 5: Melhorar URLs das Plataformas

Algumas URLs podem estar retornando páginas vazias. Atualizar para URLs de busca mais genéricas:

```typescript
function buildPlatformUrl(platform: string, brand: string, model: string): string {
  const searchTerm = `${brand} ${model}`.trim();
  const query = encodeURIComponent(searchTerm);
  
  switch (platform) {
    case 'icarros':
      // URL de busca genérica
      return `https://www.icarros.com.br/ache/listaanuncios.jsp?ord=35&pag=1&sop=esc_2.1_-esc_${encodeURIComponent(brand)}&mession=1&palavra=${encodeURIComponent(model)}`;
    case 'webmotors':
      return `https://www.webmotors.com.br/carros/estoque?tipoveiculo=carros&estadocidade=&marca1=${encodeURIComponent(brand)}&modelo1=${encodeURIComponent(model)}`;
    case 'olx':
      return `https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios?q=${query}`;
    case 'mercadolivre':
      // URL de busca direta
      return `https://lista.mercadolivre.com.br/veiculos/carros-caminhonetes/${query}`;
    case 'kavak':
      return `https://www.kavak.com/br/busca?search=${query}`;
    case 'seminovos':
      return `https://www.seminovos.com.br/carro?q=${query}`;
    default:
      return `https://www.google.com/search?q=${query}+carro+venda`;
  }
}
```

### Correção 6: Validação de Imagem Melhorada

```typescript
// Na transformação final
imageUrl: (() => {
  const img = listing.imageUrl;
  if (!img) return null;
  if (img === '/placeholder.svg') return null;
  if (!img.startsWith('http')) return null;
  // Verificar se parece ser uma imagem real
  const imgLower = img.toLowerCase();
  if (imgLower.includes('placeholder') || imgLower.includes('default') || imgLower.includes('icon')) {
    return null;
  }
  // Verificar extensões comuns de imagem ou URLs de CDN
  const isImageUrl = /\.(jpg|jpeg|png|webp|gif)/i.test(img) || 
                     img.includes('cloudinary') ||
                     img.includes('imgix') ||
                     img.includes('amazonaws') ||
                     img.includes('mlstatic'); // Mercado Livre
  return isImageUrl ? img : null;
})(),
```

---

## Resumo das Mudancas

| Problema | Solução |
|----------|---------|
| Preço R$ 16.200 vira 1.620.000 | Corrigir `parsePrice` para detectar centavos |
| Limite de preço muito baixo | Aumentar de 2M para 5M |
| Imagens não extraídas | Melhorar prompt do Firecrawl + validação |
| Timeout OLX | Aumentar timeout + retry |
| URLs não retornam resultados | Usar URLs de busca genéricas |

## Resultado Esperado

| Antes | Depois |
|-------|--------|
| 1 veículo | Múltiplos veículos de todas plataformas |
| Preço errado (1.620.000) | Preço correto (16.200) |
| Sem imagem | Imagem real do veículo |
| URL fictícia | URL real do anúncio |
