
# Plano de Correção: Extração Robusta de Anúncios Reais

## Diagnóstico Detalhado

### Análise dos Resultados Atuais

| Plataforma | Encontrados | Problema |
|------------|-------------|----------|
| Webmotors | 1 | Poucos resultados |
| iCarros | 3 | OK, mas poderia ter mais |
| Seminovos | 1 | imageUrl é URL do anúncio, não da foto! |
| OLX | 0 | Timeout 408 em todas tentativas |
| Mercado Livre | 0 | Nenhum resultado extraído |
| Kavak | 0 | Nenhum resultado extraído |

### Problema Principal: imageUrl Inválida

Exemplo real do Seminovos:
```
imageUrl: "https://seminovos.com.br/hyundai-hb20-2014-2014--4775967"
```
Isso é a URL do ANÚNCIO, não da IMAGEM! A validação atual aceita porque contém "seminovos.com.br".

---

## Correções Propostas

### Arquivo: `supabase/functions/search-vehicles/index.ts`

### Correção 1: Validar que imageUrl é realmente uma imagem

Imagens reais DEVEM:
- Terminar com extensão de imagem (.jpg, .jpeg, .png, .webp, .gif)
- OU conter "/img", "/image", "/foto", "/photo" no path
- OU ser de CDN de imagem conhecida com path de imagem

```typescript
function isValidImageUrl(url: string | undefined): boolean {
  if (!url || url === '' || url === 'undefined') return false;
  if (url === '/placeholder.svg') return false;
  if (!url.startsWith('http')) return false;
  
  const urlLower = url.toLowerCase();
  
  // Rejeitar domínios fake
  const fakeDomains = ['example.com', 'example.org', 'test.com', 'placeholder.com', 'dummy.com', 'fake.com', 'sample.com'];
  if (fakeDomains.some(d => urlLower.includes(d))) {
    console.log(`Imagem de domínio fake rejeitada: ${url}`);
    return false;
  }
  
  // Rejeitar palavras-chave de placeholder
  if (urlLower.includes('placeholder') || urlLower.includes('/default') || urlLower.includes('/icon') || urlLower.includes('/logo')) {
    return false;
  }
  
  // NOVA VALIDAÇÃO: Deve parecer uma URL de imagem
  // Opção 1: Extensão de imagem no final
  const hasImageExtension = /\.(jpg|jpeg|png|webp|gif|avif)(\?.*)?$/i.test(url);
  
  // Opção 2: Path contém indicador de imagem
  const hasImagePath = /(\/img|\/image|\/foto|\/photo|\/thumb|\/pictures|\/fotos|dbimg|imgadicional)/i.test(url);
  
  // Opção 3: CDN de imagem conhecida
  const validImageCDNs = [
    'olxcdn.com',
    'img.olx.com',
    'image.webmotors.com.br',
    'mlstatic.com',
    'http2.mlstatic',
    'img0.icarros.com',
    'img1.icarros.com',
    'img.kavak.services',
    'cloudinary.com',
    'amazonaws.com',
    'imgix.net',
  ];
  const isFromImageCDN = validImageCDNs.some(cdn => urlLower.includes(cdn));
  
  // Deve satisfazer pelo menos UMA das condições de imagem
  const isImage = hasImageExtension || hasImagePath || isFromImageCDN;
  
  if (!isImage) {
    console.log(`URL não parece ser imagem: ${url}`);
    return false;
  }
  
  return true;
}
```

### Correção 2: Melhorar prompt do Firecrawl para diferenciar imageUrl de directUrl

```typescript
prompt: `IMPORTANT: Only extract information that is ACTUALLY VISIBLE on the page. Do NOT invent or hallucinate any data.

Extract ONLY real vehicle listings that have ALL of these visible on the page:
- A vehicle photo (not icons, logos, or placeholders)
- A price in Brazilian Real (R$)
- A clickable link to the specific listing

For each REAL listing visible on the page:
- title: the exact vehicle title as shown (brand + model + version)
- price: the exact price shown (e.g., "R$ 89.900" or "89900")
- mileage: kilometers if visible (e.g., "45.000 km") - leave empty if not shown
- year: the year if visible (e.g., "2020" or "2019/2020")
- location: city/state if visible (e.g., "São Paulo - SP")
- imageUrl: the src attribute of the vehicle PHOTO <img> tag - must end with .jpg, .jpeg, .png, .webp or similar image extension. This is NOT the listing URL!
- directUrl: the href attribute of the <a> tag that links to this listing's detail page

CRITICAL RULES:
- imageUrl must be an actual image file URL (ends with .jpg, .webp, .png, etc), NOT the listing page URL
- directUrl is the listing page URL (NOT the image)
- If you cannot find a real image URL, return empty string "" for imageUrl
- If you cannot find the real listing link, return empty string "" for directUrl
- Do NOT use example.com, test.com, placeholder.com or any made-up URLs
- Do NOT invent listings that don't exist on the page
- Do NOT hallucinate or fabricate any data
- Only extract listings for ${brand} ${model} vehicles`
```

### Correção 3: Adicionar mais CDNs de imagem conhecidas

Expandir a lista para cobrir variações dos marketplaces:

```typescript
const validImageCDNs = [
  // OLX
  'olxcdn.com',
  'img.olx.com.br',
  'akamaized.net',
  // Webmotors
  'image.webmotors.com.br',
  'webmotors.com.br/_fotos',
  // Mercado Livre
  'mlstatic.com',
  'http2.mlstatic',
  'meli-image',
  // iCarros
  'img0.icarros.com',
  'img1.icarros.com',
  'icarros.com/dbimg',
  // Kavak
  'img.kavak.services',
  'kavak.com/images',
  // Seminovos
  'seminovos.com.br/fotos',
  'seminovos.com.br/img',
  // CDNs gerais
  'cloudinary.com',
  'amazonaws.com',
  'imgix.net',
  'cloudfront.net',
];
```

### Correção 4: Aumentar timeout e waitFor para páginas dinâmicas

```typescript
// Aumentar tempos para permitir carregamento completo
timeout: 60000,  // 60 segundos
waitFor: 5000,   // 5 segundos para JS carregar
```

### Correção 5: Aceitar anúncios sem imagem válida, mas marcá-los

Em vez de rejeitar anúncios sem imagem (perdendo dados válidos), aceitar mas indicar claramente:

```typescript
// Em isValidVehicleListing - REMOVER exigência de imagem
// Imagem é desejável mas não obrigatória
function isValidVehicleListing(...): boolean {
  if (!listing.title) return false;
  
  // URL de destino continua obrigatória
  if (!listing.directUrl || listing.directUrl === '' || listing.directUrl === 'undefined') {
    console.log(`Rejeitado: Sem URL - ${listing.title}`);
    return false;
  }
  
  if (!isValidUrl(listing.directUrl)) {
    console.log(`Rejeitado: URL inválida - ${listing.directUrl}`);
    return false;
  }
  
  // NÃO rejeitar por falta de imagem - apenas logar
  if (!listing.imageUrl || !isValidImageUrl(listing.imageUrl)) {
    console.log(`Aviso: Sem imagem válida - ${listing.title}`);
    // Continuar processando
  }
  
  // ... resto das validações (modelo, marca, preço, ano)
}
```

---

## Resumo das Alterações

| Arquivo | Mudança |
|---------|---------|
| `search-vehicles/index.ts` | Validar extensão de imagem em isValidImageUrl |
| `search-vehicles/index.ts` | Expandir lista de CDNs de imagem |
| `search-vehicles/index.ts` | Melhorar prompt para distinguir imageUrl vs directUrl |
| `search-vehicles/index.ts` | Aumentar timeout para 60s e waitFor para 5s |
| `search-vehicles/index.ts` | Aceitar anúncios sem imagem (não rejeitar) |

---

## Resultado Esperado

| Antes | Depois |
|-------|--------|
| 5 anúncios totais | 15-20 anúncios |
| Seminovos com URL errada de imagem | Seminovos aceito, sem imagem exibida |
| OLX timeout 408 | OLX com mais tempo para responder |
| Apenas iCarros e Webmotors funcionando | 4+ plataformas retornando dados |
| Anúncios rejeitados por falta de imagem | Anúncios aceitos, imagem opcional |

---

## Fluxo de Validação Atualizado

```text
Firecrawl Extração
       |
       v
+-------------------+
| Tem directUrl?    |--No--> Rejeitado
+-------------------+
       |Yes
       v
+-------------------+
| URL é válida?     |--No--> Rejeitado
| (domínio real,    |
|  não fake)        |
+-------------------+
       |Yes
       v
+-------------------+
| Modelo buscado    |--No--> Rejeitado
| no título?        |
+-------------------+
       |Yes
       v
+-------------------+
| Preço válido?     |--No--> Rejeitado
| (5k-5M)           |
+-------------------+
       |Yes
       v
+-------------------+
| Ano válido?       |--No--> Rejeitado
| (1990-2026)       |
+-------------------+
       |Yes
       v
+-------------------+
| imageUrl válida?  |--No--> ACEITO (sem imagem)
| (extensão imagem) |
+-------------------+
       |Yes
       v
   ACEITO (com imagem)
```
