
# Correção da Busca de Veículos: Dados Fictícios e Sem Imagem

## Diagnóstico do Problema

Após análise das imagens e do código, identifiquei que os veículos com problemas (sem imagem, nomes errados como "Peugeot Civic", URLs fictícias) são **dados inventados** pelo sistema de extração do Firecrawl quando não consegue encontrar dados reais.

### Padrão identificado nos veículos problemáticos:

| Característica | Veículos Problemáticos | Veículos Corretos |
|----------------|----------------------|-------------------|
| Imagem | Sem imagem (placeholder) | Imagem real de carro |
| Marca | Inventada (Peugeot, Volkswagen, Fiat + Civic) | Correta (Honda Civic) |
| URL | `example.com/listing2` ou similar | URL real da plataforma |
| Fonte | Geralmente Mercadolivre/Seminovos | OLX, iCarros reais |

---

## Causas Raiz

### 1. LLM do Firecrawl inventando dados
Quando a extração não encontra anúncios reais, o modelo de linguagem preenche com dados fictícios usando o schema fornecido.

### 2. Validação insuficiente
A função `isValidVehicleListing` apenas verifica se o título contém a marca OU o modelo, mas não valida:
- Se a URL é real (não é example.com)
- Se a imagem existe (não é placeholder)
- Se a marca do título corresponde à marca buscada

### 3. Mismatch de dados Frontend/Backend
O backend retorna campos diferentes do que o frontend espera, embora não cause diretamente o problema de dados fictícios.

---

## Solução Proposta

### Arquivo a Modificar

| Arquivo | Mudança |
|---------|---------|
| `supabase/functions/search-vehicles/index.ts` | Adicionar validações rigorosas e ajustar formato de resposta |

---

## Implementacao Tecnica

### 1. Validar URLs para filtrar dados fictícios

Adicionar função que detecta URLs fictícias:

```typescript
function isValidUrl(url: string | undefined): boolean {
  if (!url || url === '#') return false;
  
  // URLs fictícias conhecidas
  const fakePatterns = [
    'example.com',
    'example.org',
    'placeholder',
    'lorem',
    'test.com',
    'fake',
    'sample'
  ];
  
  const urlLower = url.toLowerCase();
  if (fakePatterns.some(pattern => urlLower.includes(pattern))) {
    return false;
  }
  
  // Deve começar com http ou https
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return false;
  }
  
  return true;
}
```

### 2. Validar se marca é compatível com modelo

Para "Civic", apenas aceitar Honda. Criar mapeamento de modelos exclusivos:

```typescript
const EXCLUSIVE_MODELS: Record<string, string[]> = {
  'civic': ['honda'],
  'corolla': ['toyota'],
  'gol': ['volkswagen'],
  'onix': ['chevrolet'],
  'polo': ['volkswagen'],
  'hb20': ['hyundai'],
  'renegade': ['jeep'],
  'compass': ['jeep'],
  'kicks': ['nissan'],
  'tracker': ['chevrolet'],
  'creta': ['hyundai'],
  'hilux': ['toyota'],
  's10': ['chevrolet'],
  'ranger': ['ford'],
  'amarok': ['volkswagen'],
  'sentra': ['nissan'],
  'city': ['honda'],
  'fit': ['honda'],
  'yaris': ['toyota'],
  'etios': ['toyota'],
};
```

### 3. Melhorar isValidVehicleListing

```typescript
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
  
  const title = listing.title.toLowerCase();
  const modelLower = model.toLowerCase();
  
  // 1. Verificar URL válida (não fictícia)
  if (!isValidUrl(listing.directUrl)) {
    console.log(`Rejeitado: URL inválida - ${listing.directUrl}`);
    return false;
  }
  
  // 2. Verificar se contém o modelo buscado
  if (!title.includes(modelLower)) {
    return false;
  }
  
  // 3. Verificar se a marca no título é compatível
  const exclusiveBrands = EXCLUSIVE_MODELS[modelLower];
  if (exclusiveBrands) {
    const titleHasExclusiveBrand = exclusiveBrands.some(
      b => title.includes(b)
    );
    const titleHasWrongBrand = [
      'peugeot', 'renault', 'fiat', 'volkswagen', 'chevrolet', 
      'ford', 'toyota', 'honda', 'hyundai', 'nissan', 'jeep', 'bmw'
    ].filter(b => !exclusiveBrands.includes(b))
     .some(b => title.includes(b));
    
    if (titleHasWrongBrand && !titleHasExclusiveBrand) {
      console.log(`Rejeitado: Marca incompatível - ${listing.title}`);
      return false;
    }
  }
  
  // 4. Validar preço e ano
  const price = parsePrice(listing.price || '0');
  if (price < 5000 || price > 2000000) return false;
  
  const year = parseYear(listing.year || '0');
  const currentYear = new Date().getFullYear();
  if (year < 1990 || year > currentYear + 1) return false;
  
  return true;
}
```

### 4. Ajustar formato de resposta

Transformar os dados para o formato esperado pelo frontend:

```typescript
// Ao final, antes de retornar
const vehicles = uniqueListings.map(listing => {
  // Extrair marca do título
  const titleParts = listing.title.split(' ');
  const brand = titleParts[0] || searchBrand || 'Desconhecida';
  const modelName = titleParts.slice(1).join(' ') || model;
  
  return {
    id: listing.id,
    brand: brand,
    model: modelName,
    year: listing.year,
    price: listing.price,
    mileage: listing.mileage || null,
    location: listing.location,
    imageUrl: listing.imageUrl && listing.imageUrl !== '/placeholder.svg' 
      ? listing.imageUrl 
      : null,
    score: listing.trustScore,
    alerts: listing.analysis.riskFactors,
    highlights: listing.analysis.positiveFactors,
    sourceUrl: listing.directUrl !== '#' ? listing.directUrl : null,
    sourcePlatform: listing.source,
  };
});

return new Response(
  JSON.stringify({
    vehicles: vehicles,  // Frontend espera "vehicles"
    metadata: { ... }
  }),
  { headers: { ...corsHeaders, "Content-Type": "application/json" } }
);
```

---

## Resultados Esperados

| Antes | Depois |
|-------|--------|
| 40 anúncios (com fictícios) | Apenas anúncios reais |
| "Peugeot Civic", "Fiat Civic" | Apenas "Honda Civic" |
| URLs example.com | URLs reais das plataformas |
| Muitos sem imagem | Apenas anúncios com dados válidos |
| Dados não aparecem no card | Formato correto para VehicleData |

---

## Resumo das Mudanças

1. **Adicionar** função `isValidUrl()` para detectar URLs fictícias
2. **Adicionar** mapeamento `EXCLUSIVE_MODELS` para validar compatibilidade marca/modelo
3. **Melhorar** `isValidVehicleListing()` com validações mais rigorosas
4. **Transformar** resposta para formato `vehicles` esperado pelo frontend
5. **Filtrar** listagens sem URL válida ou com marca incompatível
