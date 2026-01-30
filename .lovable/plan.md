
# Plano de Correção: Persistência, Nome de Veículos e Otimização de Loading

## Resumo dos Problemas Identificados

| Problema | Causa | Impacto |
|----------|-------|---------|
| Resultados desaparecem ao navegar | Estado local em `useState` | Usuário perde contexto da busca |
| "Desconhecida Civic" nos títulos | Backend força `brand + model` separados | Nomes incorretos nos cards |
| Barra trava em 90% | Limite fixo no timer simulado | Experiência ruim de carregamento |

---

## Solução 1: Persistir Resultados de Busca

### Arquivos a Modificar
- `src/pages/SearchVehicles.tsx`

### Abordagem
Usar `sessionStorage` para manter os resultados durante a sessão de navegação. Os dados são automaticamente limpos ao fechar a aba.

### Mudanças Técnicas

1. **Carregar resultados salvos ao montar o componente:**
```typescript
// Dentro do componente, após declarar estados
useEffect(() => {
  const savedResults = sessionStorage.getItem("searchResults");
  const savedFilters = sessionStorage.getItem("searchFilters");
  
  if (savedResults) {
    setResults(JSON.parse(savedResults));
    setHasSearched(true);
  }
  
  if (savedFilters) {
    const filters = JSON.parse(savedFilters);
    setBrand(filters.brand || "");
    setModel(filters.model || "");
    setYearMin(filters.yearMin || "");
    setYearMax(filters.yearMax || "");
    setState(filters.state || "");
    setPriceMax(filters.priceMax || "");
  }
}, []);
```

2. **Salvar resultados após busca bem-sucedida:**
```typescript
// Após receber os dados
if (data?.vehicles) {
  setResults(data.vehicles);
  sessionStorage.setItem("searchResults", JSON.stringify(data.vehicles));
  sessionStorage.setItem("searchFilters", JSON.stringify({
    brand, model, yearMin, yearMax, state, priceMax
  }));
  // ... toast
}
```

3. **Limpar ao clicar em "Limpar":**
```typescript
const clearFilters = () => {
  setBrand("");
  setModel("");
  setYearMin("");
  setYearMax("");
  setState("");
  setPriceMax("");
  setResults([]);
  setHasSearched(false);
  sessionStorage.removeItem("searchResults");
  sessionStorage.removeItem("searchFilters");
};
```

---

## Solução 2: Usar Título Original do Anúncio

### Arquivos a Modificar
- `supabase/functions/search-vehicles/index.ts`
- `src/components/VehicleCard.tsx`

### Problema Atual
O backend separa `brand` e `model`, mas quando não detecta a marca usa "Desconhecida":
```typescript
// Linha 567-579 do backend
let detectedBrand = searchBrand || 'Desconhecida';
```

O frontend depois concatena:
```tsx
// VehicleCard.tsx linha 235
{vehicle.brand} {vehicle.model}
```

### Mudança no Backend

Adicionar campo `title` ao formato de resposta com o título original:

```typescript
// Na transformação de vehicles (linha 577-613)
return {
  id: listing.id,
  title: listing.title,  // TÍTULO ORIGINAL DO ANÚNCIO
  brand: detectedBrand,  // Manter para compatibilidade
  model: model,
  year: listing.year,
  price: listing.price,
  // ... resto igual
};
```

### Mudança no Frontend (VehicleCard)

Atualizar interface e usar `title`:

```typescript
// Interface VehicleData (linha 11-25)
export interface VehicleData {
  id: string;
  title?: string;  // NOVO - título original do anúncio
  brand: string;   // Manter para fallback
  model: string;   // Manter para fallback
  // ... resto igual
}
```

```tsx
// No render do título (linha 234-236)
<h3 className="font-semibold text-lg leading-tight">
  {vehicle.title || `${vehicle.brand} ${vehicle.model}`}
</h3>
```

---

## Solução 3: Otimizar Experiência de Loading

### Arquivos a Modificar
- `src/components/SearchProgress.tsx`

### Problemas Atuais
1. Progresso para em 90% (`if (prev >= 90) return prev;`)
2. Incremento aleatório cria inconsistência
3. Não há feedback quando a busca realmente termina

### Mudanças Técnicas

1. **Distribuir o progresso uniformemente até 85%:**
```typescript
useEffect(() => {
  if (!isSearching) {
    setProgress(0);
    setPlatforms(initialPlatforms);
    setCurrentMessage("Iniciando busca...");
    return;
  }

  // Progresso suave até 85% em ~30 segundos (busca típica)
  const totalDuration = 30000; // 30s
  const maxSimulatedProgress = 85;
  const updateInterval = 500; // Atualiza a cada 500ms
  const incrementPerStep = (maxSimulatedProgress / (totalDuration / updateInterval));

  const interval = setInterval(() => {
    setProgress(prev => {
      if (prev >= maxSimulatedProgress) return prev;
      const newProgress = Math.min(prev + incrementPerStep, maxSimulatedProgress);
      
      setCurrentMessage(getCurrentMessage(newProgress));
      updatePlatformStatuses(newProgress);
      
      return newProgress;
    });
  }, updateInterval);

  return () => clearInterval(interval);
}, [isSearching, getCurrentMessage, updatePlatformStatuses]);
```

2. **Completar para 100% quando a busca terminar:**

Adicionar prop para indicar conclusão e animar suavemente:

```typescript
interface SearchProgressProps {
  isSearching: boolean;
  isComplete?: boolean;  // NOVO - indica que a busca finalizou
}

// Adicionar useEffect para completar
useEffect(() => {
  if (isComplete) {
    // Animar de onde está até 100% em 500ms
    const completeInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(completeInterval);
          return 100;
        }
        return Math.min(prev + 5, 100);
      });
    }, 50);
    
    setCurrentMessage("Busca concluída!");
    
    // Marcar todas as plataformas como concluídas
    setPlatforms(prev => prev.map(p => ({ ...p, status: 'completed' })));
    
    return () => clearInterval(completeInterval);
  }
}, [isComplete]);
```

3. **Ajustar progressStages para distribuição melhor:**
```typescript
const progressStages = [
  { min: 0, max: 5, message: "Iniciando busca..." },
  { min: 5, max: 10, message: "Preparando filtros..." },
  { min: 10, max: 22, message: "Consultando iCarros...", platform: 'icarros' },
  { min: 22, max: 35, message: "Consultando Webmotors...", platform: 'webmotors' },
  { min: 35, max: 48, message: "Consultando OLX...", platform: 'olx' },
  { min: 48, max: 60, message: "Consultando Mercado Livre...", platform: 'mercadolivre' },
  { min: 60, max: 72, message: "Consultando Kavak...", platform: 'kavak' },
  { min: 72, max: 85, message: "Consultando Seminovos...", platform: 'seminovos' },
  { min: 85, max: 92, message: "Analisando anúncios..." },
  { min: 92, max: 100, message: "Finalizando..." },
];
```

4. **Atualizar SearchVehicles para passar isComplete:**
```tsx
// Em SearchVehicles.tsx
const [searchComplete, setSearchComplete] = useState(false);

// No handleSearch, antes de setIsLoading(false):
setSearchComplete(true);
// Aguardar animação de conclusão
setTimeout(() => {
  setIsLoading(false);
  setSearchComplete(false);
}, 600);

// No render:
<SearchProgress isSearching={isLoading} isComplete={searchComplete} />
```

---

## Resumo das Alterações por Arquivo

| Arquivo | Mudanças |
|---------|----------|
| `src/pages/SearchVehicles.tsx` | + Persistência com sessionStorage<br>+ Estado `searchComplete`<br>+ Limpar storage no "Limpar" |
| `supabase/functions/search-vehicles/index.ts` | + Campo `title` na resposta |
| `src/components/VehicleCard.tsx` | + Prop `title` na interface<br>+ Usar `title` como preferência |
| `src/components/SearchProgress.tsx` | + Prop `isComplete`<br>+ Animação de conclusão<br>+ Distribuição uniforme do progresso |

---

## Próximas Etapas do Projeto

Com base no contexto do projeto (busca de veículos com análise de risco), as próximas funcionalidades pendentes incluem:

1. **Página de Análise Detalhada** - Ao clicar em "Ver Análise" em um veículo
2. **Consulta por Placa** - Página `/consulta-placa` já existe mas precisa implementação
3. **Autenticação de Usuário** - Para salvar buscas e histórico
4. **Sistema de Pagamentos** - Para monetização (Stripe já está como dependência)
5. **Histórico de Buscas** - Visualizar consultas anteriores

A próxima prioridade recomendada é implementar a **Página de Análise Detalhada** do veículo, pois o botão "Ver Análise" já existe nos cards.
