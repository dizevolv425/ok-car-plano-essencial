

# Plano de Correção: Extração Precisa de Anúncios Reais

## Diagnóstico Definitivo

### Problema Principal
O Firecrawl está permitindo que o LLM **invente dados** quando não consegue extrair corretamente. Isso explica:

| Dado Fake | Evidência |
|-----------|-----------|
| `example.com/hb20-comfort-1-0.jpg` | Padrão de URL inventada pelo LLM |
| "HB20 Comfort 1.0" sem imagem real | Título genérico fabricado |
| URLs da OLX sem imagem real | LLM inventou títulos mas não conseguiu URLs |

### Problema Secundário
O regex para OLX (`/vi/\d+/`) está errado - URLs reais terminam com `-1464221841` (ID numérico no final).

---

## Solução Técnica

### Arquivo: `supabase/functions/search-vehicles/index.ts`

### Correção 1: Adicionar Prompt Anti-Alucinação

O Firecrawl suporta instruções para NÃO inventar dados. Atualizar o prompt:

```typescript
// Linhas 289-302 - prompt atual
prompt: `Extract all vehicle listings from this page...`

// CORREÇÃO: Prompt explícito anti-alucinação
prompt: `IMPORTANT: Only extract information that is ACTUALLY VISIBLE on the page. Do NOT invent or hallucinate any data.

Extract ONLY real vehicle listings that have ALL of these visible on the page:
- A vehicle photo (not icons, logos, or placeholders)
- A price in Brazilian Real (R$)
- A clickable link to the specific listing

For each REAL listing visible on the page:
- title: the exact vehicle title as shown
- price: the exact price shown
- mileage: kilometers if visible (leave empty if not shown)
- year: the year if visible
- location: city/state if visible
- imageUrl: the ACTUAL image URL from the page (must be a real photo, not placeholder)
- directUrl: the ACTUAL href link to this listing

CRITICAL RULES:
- If you cannot find a real image URL, return empty string for imageUrl
- If you cannot find the real listing link, return empty string for directUrl
- Do NOT use example.com, test.com, or any made-up URLs
- Do NOT invent listings that don't exist on the page
- Only extract listings for ${brand} ${model} vehicles`
```

### Correção 2: Exigir Imagem e URL Válidos

Anúncios reais SEMPRE têm imagem e link. Se não tem, foi inventado:

```typescript
// Em isValidVehicleListing - após linha 390
function isValidVehicleListing(
  listing: { 
    title?: string; 
    price?: string | number; 
    year?: string | number;
    directUrl?: string;
    imageUrl?: string;
  },
  brand: string,
  model: string
): boolean {
  if (!listing.title) return false;
  
  // NOVA REGRA: Anúncio real SEMPRE tem imagem
  if (!listing.imageUrl || listing.imageUrl === '' || listing.imageUrl === 'undefined') {
    console.log(`Rejeitado: Sem imagem - ${listing.title}`);
    return false;
  }
  
  // NOVA REGRA: Anúncio real SEMPRE tem URL de destino
  if (!listing.directUrl || listing.directUrl === '' || listing.directUrl === 'undefined') {
    console.log(`Rejeitado: Sem URL - ${listing.title}`);
    return false;
  }
  
  // ... resto das validações
}
```

### Correção 3: Corrigir Regex da OLX

```typescript
// Linha 168 - ATUAL (incorreto)
if (urlObj.hostname.includes('olx') && !pathname.match(/\/vi\/\d+/)) {

// CORREÇÃO: ID numérico no final do pathname
if (urlObj.hostname.includes('olx')) {
  // URLs da OLX terminam com ID: .../nome-do-anuncio-1234567890
  const hasNumericId = pathname.match(/-\d{6,}$/);
  if (!hasNumericId) {
    console.log(`URL OLX sem ID numérico: ${url}`);
    return false;
  }
}
```

### Correção 4: Validar CDN de Imagem Antes de Aceitar

```typescript
function isValidImageUrl(url: string | undefined): boolean {
  if (!url || url === '' || url === 'undefined') return false;
  if (url === '/placeholder.svg') return false;
  if (!url.startsWith('http')) return false;
  
  const urlLower = url.toLowerCase();
  
  // Rejeitar domínios fake
  const fakeDomains = ['example.com', 'example.org', 'test.com', 'placeholder.com', 'dummy.com', 'fake.com'];
  if (fakeDomains.some(d => urlLower.includes(d))) {
    return false;
  }
  
  // Rejeitar palavras-chave de placeholder
  if (urlLower.includes('placeholder') || urlLower.includes('/default') || urlLower.includes('/icon')) {
    return false;
  }
  
  // Imagem DEVE vir de CDN de marketplace conhecida
  const validImageCDNs = [
    'olxcdn.com',
    'img.olx.com',
    'webmotors.com.br',
    'mlstatic.com',    // Mercado Livre
    'http2.mlstatic',  // Mercado Livre CDN
    'icarros.com',
    'kavak.com',
    'seminovos.com.br',
  ];
  
  const hasValidCDN = validImageCDNs.some(cdn => urlLower.includes(cdn));
  if (!hasValidCDN) {
    console.log(`Imagem de CDN desconhecida: ${url}`);
    return false;
  }
  
  return true;
}
```

---

## Fluxo de Validação Final

```text
┌─────────────────────────────────────────────┐
│           Firecrawl Extração                │
│  (com prompt anti-alucinação)               │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│         Validação Básica                    │
│  - Tem título? ✓                            │
│  - Tem imagem? ✓ (obrigatório!)             │
│  - Tem directUrl? ✓ (obrigatório!)          │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│         Validação de Imagem                 │
│  - É de CDN conhecida? ✓                    │
│  - Não é example.com? ✓                     │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│         Validação de URL                    │
│  - É de domínio válido? ✓                   │
│  - Tem ID de anúncio? ✓                     │
│  - Não é padrão fake? ✓                     │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│         Validação de Conteúdo               │
│  - Contém modelo buscado? ✓                 │
│  - Preço válido? ✓                          │
│  - Ano válido? ✓                            │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
             ✅ ACEITO
```

---

## Resumo das Alterações

| Arquivo | Mudança |
|---------|---------|
| `search-vehicles/index.ts` | Prompt anti-alucinação explícito |
| `search-vehicles/index.ts` | Exigir imagem E URL como obrigatórios |
| `search-vehicles/index.ts` | Corrigir regex OLX: `-\d{6,}$` |
| `search-vehicles/index.ts` | Validar CDN de imagem conhecida |

---

## Resultado Esperado

| Antes | Depois |
|-------|--------|
| Anúncios sem imagem real | Rejeitados automaticamente |
| URLs `example.com` | Impossível (sem imagem = sem anúncio) |
| OLX: 0/11 aceitos | OLX: 8-10/11 aceitos (reais) |
| 5 veículos (com lixo) | 10-15 veículos reais |

A mudança principal é tratar **imagem válida como requisito obrigatório** - anúncios de marketplaces SEMPRE têm foto. Se não tem foto de CDN conhecida, não é anúncio real.

