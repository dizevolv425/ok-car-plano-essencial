

# Correção Completa: Busca Multi-Plataforma de Veículos

## Diagnóstico do Problema Atual

A busca está retornando 0 resultados por dois motivos:

1. **Erro 400 do Firecrawl**: O payload está usando formato inválido (`formats: [{ type: "json", ... }]` em vez de `formats: ["extract"]`)
2. **URL genérica**: Quando só o modelo é informado (sem marca), a URL do iCarros não filtra nada
3. **Cobertura limitada**: Apenas iCarros e Webmotors estão configurados

---

## Solução: Busca em TODAS as Plataformas de Seminovos do Brasil

### Plataformas a Integrar

| Plataforma | URL Base | Tipo de Busca |
|------------|----------|---------------|
| **iCarros** | icarros.com.br/comprar | Query param `texto=` |
| **Webmotors** | webmotors.com.br/carros | Query params `marca1=`, `modelo1=` |
| **OLX** | olx.com.br/autos-e-pecas | Query param `q=` |
| **Mercado Livre** | carros.mercadolivre.com.br | Path `/busca/` |
| **Kavak** | kavak.com/br/carros-usados | Query param `search=` |
| **Seminovos** | seminovos.com.br | Query param `busca=` |
| **Mobiauto** | mobiauto.com.br/comprar | Path `/marca/modelo` |
| **Localiza Seminovos** | seminovos.localiza.com | Query param `busca=` |
| **Carros na Web** | carrosnaweb.com.br | Path de busca |

---

## Arquivos a Modificar

| Arquivo | Mudança |
|---------|---------|
| `supabase/functions/search-vehicles/index.ts` | Reescrever completamente com multi-plataforma |

---

## Implementação Técnica

### 1. Corrigir Payload do Firecrawl (Elimina erro 400)

**Antes (inválido):**
```typescript
formats: [{ type: "json", schema: ..., prompt: ... }]
```

**Depois (correto):**
```typescript
{
  url: "...",
  formats: ["extract"],
  extract: {
    schema: { ... },
    prompt: "Extraia todos os anúncios de veículos..."
  },
  waitFor: 3000
}
```

### 2. Estrutura de Builders de URL por Plataforma

```typescript
const platformBuilders = {
  icarros: (brand, model, filters) => {
    const terms = [brand, model].filter(Boolean).join('+');
    let url = `https://www.icarros.com.br/comprar/brasil?texto=${terms}`;
    if (filters.yearMin) url += `&anoini=${filters.yearMin}`;
    if (filters.yearMax) url += `&anofim=${filters.yearMax}`;
    return url;
  },
  
  webmotors: (brand, model, filters) => {
    let url = `https://www.webmotors.com.br/carros/estoque/`;
    const params = [];
    if (brand) params.push(`marca1=${brand}`);
    if (model) params.push(`modelo1=${model}`);
    if (filters.yearMin) params.push(`aession=${filters.yearMin}`);
    return url + '?' + params.join('&');
  },
  
  olx: (brand, model) => {
    const terms = [brand, model].filter(Boolean).join('+');
    return `https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios/estado-sc?q=${terms}`;
  },
  
  mercadolivre: (brand, model) => {
    const terms = [brand, model].filter(Boolean).join('-');
    return `https://carros.mercadolivre.com.br/${terms}`;
  },
  
  kavak: (brand, model) => {
    const terms = [brand, model].filter(Boolean).join('+');
    return `https://www.kavak.com/br/carros-usados?search=${terms}`;
  },
  
  seminovos: (brand, model) => {
    const terms = [brand, model].filter(Boolean).join('+');
    return `https://www.seminovos.com.br/busca?busca=${terms}`;
  },
  
  mobiauto: (brand, model) => {
    if (brand && model) {
      return `https://www.mobiauto.com.br/comprar/${brand.toLowerCase()}/${model.toLowerCase()}`;
    }
    const terms = [brand, model].filter(Boolean).join('+');
    return `https://www.mobiauto.com.br/comprar?q=${terms}`;
  },
  
  localiza: (brand, model) => {
    const terms = [brand, model].filter(Boolean).join('+');
    return `https://seminovos.localiza.com/busca?busca=${terms}`;
  }
};
```

### 3. Estratégia de Scraping Paralelo

```typescript
// Scraping em paralelo de todas as plataformas
const platformsToScrape = ['icarros', 'webmotors', 'olx', 'mercadolivre', 'kavak', 'seminovos'];

const scrapePromises = platformsToScrape.map(platform => 
  scrapeFromPlatform(platform, brand, model, filters)
    .catch(err => {
      console.log(`${platform} falhou:`, err.message);
      return []; // Não quebra se uma falhar
    })
);

const results = await Promise.all(scrapePromises);
const allListings = results.flat();
```

### 4. Schema de Extração Unificado

```typescript
const extractionSchema = {
  type: "object",
  properties: {
    listings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "Título do anúncio (marca modelo ano)" },
          price: { type: "number", description: "Preço em reais (só número)" },
          mileage: { type: "number", description: "Quilometragem em km (só número)" },
          year: { type: "number", description: "Ano do veículo" },
          location: { type: "string", description: "Cidade e estado" },
          imageUrl: { type: "string", description: "URL da primeira imagem" },
          directUrl: { type: "string", description: "Link direto para o anúncio" }
        }
      }
    }
  }
};

const extractionPrompt = `
Extraia TODOS os anúncios de veículos visíveis nesta página.
Para cada anúncio, extraia:
- title: título completo do anúncio
- price: preço em reais (apenas número, sem R$ ou pontos)
- mileage: quilometragem (apenas número, sem "km")
- year: ano do veículo (ex: 2019)
- location: cidade e estado (ex: "São Paulo, SP")
- imageUrl: URL completa da imagem principal do veículo
- directUrl: URL completa para acessar o anúncio diretamente

Retorne no mínimo 10 anúncios se disponíveis.
`;
```

### 5. Normalização de Dados (Parsing Robusto)

```typescript
function normalizePrice(value: any): number {
  if (typeof value === 'number') return value;
  if (!value) return 0;
  // Remove R$, pontos de milhar, espaços
  const cleaned = String(value).replace(/[R$\s.]/g, '').replace(',', '.');
  return parseFloat(cleaned) || 0;
}

function normalizeMileage(value: any): number | null {
  if (typeof value === 'number') return value;
  if (!value) return null;
  // Remove "km", pontos, espaços
  const cleaned = String(value).replace(/[km\s.]/gi, '');
  return parseInt(cleaned) || null;
}

function normalizeYear(value: any): number {
  if (typeof value === 'number') return value;
  // Extrai 4 dígitos que começam com 19 ou 20
  const match = String(value).match(/(19|20)\d{2}/);
  return match ? parseInt(match[0]) : new Date().getFullYear();
}
```

### 6. Deduplicação de Resultados

```typescript
function deduplicateListings(listings: VehicleListing[]): VehicleListing[] {
  const seen = new Set<string>();
  return listings.filter(listing => {
    // Chave única: título normalizado + preço + ano
    const key = `${listing.title?.toLowerCase().trim()}-${listing.price}-${listing.year}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
```

### 7. Tratamento de Erros Melhorado

```typescript
// Se TODAS as plataformas falharem com erro técnico
if (allErrors.length === platformsToScrape.length) {
  return new Response(
    JSON.stringify({ 
      error: 'Falha ao conectar com os sites de anúncios. Tente novamente.',
      details: allErrors 
    }),
    { status: 503, headers: corsHeaders }
  );
}

// Se algumas funcionaram mas retornaram 0
if (allListings.length === 0) {
  return new Response(
    JSON.stringify({ 
      vehicles: [],
      message: 'Nenhum anúncio encontrado para os filtros selecionados.'
    }),
    { status: 200, headers: corsHeaders }
  );
}
```

---

## Fluxo Completo

```text
1. Receber request: { brand?, model?, yearMin?, yearMax?, state? }
              ↓
2. Construir URLs para cada plataforma:
   - iCarros, Webmotors, OLX, Mercado Livre, Kavak, Seminovos, etc.
              ↓
3. Executar scraping em PARALELO (Promise.all)
              ↓
4. Para cada resposta bem-sucedida:
   - Extrair listings do JSON
   - Normalizar price, mileage, year
   - Adicionar sourcePlatform
              ↓
5. Combinar todos os resultados
              ↓
6. Deduplicar anúncios repetidos
              ↓
7. Ordenar por relevância (score)
              ↓
8. Retornar { vehicles: [...] }
```

---

## Exemplo de Resposta Final

```json
{
  "vehicles": [
    {
      "id": "icarros-abc123",
      "brand": "Honda",
      "model": "Civic",
      "year": 2019,
      "price": 98900,
      "mileage": 45000,
      "location": "São Paulo, SP",
      "imageUrl": "https://img.icarros.com/fotos/...",
      "sourceUrl": "https://www.icarros.com.br/comprar/.../abc123",
      "sourcePlatform": "iCarros",
      "score": 7.5,
      "alerts": ["Verificar histórico de manutenção"],
      "highlights": ["Preço na média do mercado"]
    },
    {
      "id": "olx-xyz789",
      "brand": "Honda",
      "model": "Civic",
      "year": 2020,
      "price": 105000,
      "mileage": 32000,
      "location": "Curitiba, PR",
      "imageUrl": "https://img.olx.com.br/...",
      "sourceUrl": "https://www.olx.com.br/autos/.../xyz789",
      "sourcePlatform": "OLX",
      "score": 8.2,
      "alerts": [],
      "highlights": ["Baixa quilometragem", "Único dono (verificar)"]
    }
  ]
}
```

---

## Limitações e Considerações

| Aspecto | Detalhes |
|---------|----------|
| **Tempo de resposta** | 5-10 segundos (scraping paralelo de 6+ sites) |
| **Rate limits** | Firecrawl tem limites; scraping paralelo consome mais créditos |
| **Estrutura HTML** | Sites podem mudar layout e quebrar extração |
| **Disponibilidade** | Alguns sites podem bloquear temporariamente |

---

## Próximos Passos

1. Reescrever `search-vehicles` com suporte multi-plataforma
2. Testar busca por "Civic" (sem marca) 
3. Testar busca por "Honda Civic"
4. Verificar se imagens, preços e links estão corretos
5. Monitorar logs para ajustar prompts de extração por plataforma

