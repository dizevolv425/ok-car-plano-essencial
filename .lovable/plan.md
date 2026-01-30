
# Plano: Página de Análise Detalhada do Veículo

## Visão Geral

Quando o usuário clica em "Ver Análise" em um `VehicleCard`, será redirecionado para uma página dedicada com análise completa gerada por IA (Perplexity). A página apresentará informações detalhadas sobre o veículo, incluindo riscos, histórico do modelo, custos de manutenção, estimativa de seguro e recomendações de inspeção.

---

## Fluxo do Usuário

```text
[Lista de Resultados]
        |
        | clica "Ver Análise"
        v
[/analise/:vehicleId]
        |
        |-- Carrega dados do veículo (sessionStorage)
        |-- Chama Edge Function para análise IA
        |
        v
[Página com análise completa]
        |
        +-- Dados do veículo (imagem, preço, specs)
        +-- Score de Confiança (gauge grande)
        +-- Análise de Risco (IA)
        +-- Problemas Comuns do Modelo (IA)
        +-- Custo de Manutenção Estimado (IA)
        +-- Estimativa de Seguro (IA)
        +-- Checklist de Inspeção
        +-- Chat IA contextualizado
```

---

## Componentes da Página

### 1. Header com Dados do Veículo
- Imagem do veículo (ou placeholder com marca)
- Titulo original do anuncio
- Marca, Modelo, Ano
- Preco formatado
- Quilometragem
- Localizacao
- Link para anuncio original

### 2. Score de Confianca (Destaque)
- `RiskGauge` em tamanho grande
- Texto explicativo do score
- Lista de alertas e destaques

### 3. Analise de Risco Detalhada
- Secao gerada por IA via Perplexity
- Analisa preco vs mercado
- Verifica quilometragem vs idade
- Identifica sinais de fraude
- Apresentada em Markdown

### 4. Problemas Comuns do Modelo
- Pesquisa automatica do modelo
- Lista de recalls conhecidos
- Defeitos frequentes reportados
- Pecas que costumam falhar

### 5. Custo de Manutencao
- Estimativa anual de manutencao
- Revisoes programadas
- Pecas de desgaste comum
- Comparacao com concorrentes

### 6. Estimativa de Seguro
- Faixa de preco de seguro
- Fatores que influenciam
- Dicas para economizar

### 7. Checklist de Inspecao
- Lista de itens para verificar
- Organizados por categoria
- Checkboxes interativos

### 8. Chat IA Contextualizado
- Widget de chat na pagina
- Pre-carregado com dados do veiculo
- Permite perguntas especificas

---

## Arquivos a Criar/Modificar

### Novos Arquivos

| Arquivo | Descricao |
|---------|-----------|
| `src/pages/VehicleAnalysis.tsx` | Pagina principal de analise |
| `supabase/functions/vehicle-analysis/index.ts` | Edge function para analise detalhada |

### Arquivos a Modificar

| Arquivo | Mudanca |
|---------|---------|
| `src/App.tsx` | Adicionar rota `/analise/:vehicleId` |
| `src/pages/SearchVehicles.tsx` | Implementar navegacao no `handleViewDetails` |
| `src/components/VehicleCard.tsx` | Adicionar `vehicleId` para navegacao |

---

## Detalhes Tecnicos

### Nova Rota

```typescript
// src/App.tsx
import VehicleAnalysis from "./pages/VehicleAnalysis";

<Route path="/analise/:vehicleId" element={<VehicleAnalysis />} />
```

### Navegacao do VehicleCard

```typescript
// src/pages/SearchVehicles.tsx
import { useNavigate } from "react-router-dom";

const navigate = useNavigate();

const handleViewDetails = (vehicle: VehicleData) => {
  // Salvar veiculo atual para a pagina de analise
  sessionStorage.setItem("analysisVehicle", JSON.stringify(vehicle));
  navigate(`/analise/${vehicle.id}`);
};
```

### Edge Function `vehicle-analysis`

```typescript
// Endpoint: POST /vehicle-analysis
// Body: { vehicle: VehicleData }
// Response: {
//   riskAnalysis: string (markdown),
//   commonProblems: string (markdown),
//   maintenanceCost: string (markdown),
//   insuranceEstimate: string (markdown),
//   inspectionChecklist: Array<{category, items: string[]}>
// }
```

A funcao fara uma chamada ao Perplexity com prompt especifico para gerar cada secao da analise, usando o modelo `sonar` para pesquisar dados atualizados do mercado brasileiro.

### Estrutura da Pagina `VehicleAnalysis.tsx`

```typescript
export default function VehicleAnalysis() {
  const { vehicleId } = useParams();
  const [vehicle, setVehicle] = useState<VehicleData | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Carregar veiculo do sessionStorage
    const stored = sessionStorage.getItem("analysisVehicle");
    if (stored) {
      const v = JSON.parse(stored);
      if (v.id === vehicleId) {
        setVehicle(v);
        fetchAnalysis(v);
      }
    }
  }, [vehicleId]);

  const fetchAnalysis = async (v: VehicleData) => {
    const { data } = await supabase.functions.invoke("vehicle-analysis", {
      body: { vehicle: v }
    });
    setAnalysis(data);
    setIsLoading(false);
  };

  // ... render
}
```

---

## Layout da Pagina

```text
+--------------------------------------------------+
|  Header (navegacao)                              |
+--------------------------------------------------+
|  Breadcrumb: Buscar > Analise > [Modelo]         |
+--------------------------------------------------+
|                                                  |
|  +-------------+  +---------------------------+  |
|  |             |  |  Titulo do Anuncio        |  |
|  |   Imagem    |  |  R$ 89.900                |  |
|  |   Veiculo   |  |  2020 | 45.000 km | SP    |  |
|  |             |  |  [Ver Anuncio Original]   |  |
|  +-------------+  +---------------------------+  |
|                                                  |
|  +---------------------------+                   |
|  |     SCORE DE CONFIANCA    |                   |
|  |         [GAUGE 8.5]       |                   |
|  |      Baixo Risco          |                   |
|  |  [alertas] [destaques]    |                   |
|  +---------------------------+                   |
|                                                  |
|  +-------------------------------------------+   |
|  | Tabs: Riscos | Problemas | Custos | Seguro|   |
|  +-------------------------------------------+   |
|  |                                           |   |
|  |   Conteudo da tab ativa (Markdown)        |   |
|  |   gerado pela IA                          |   |
|  |                                           |   |
|  +-------------------------------------------+   |
|                                                  |
|  +-------------------------------------------+   |
|  | Checklist de Inspecao                     |   |
|  | [ ] Motor - Verificar vazamentos          |   |
|  | [ ] Pneus - Conferir desgaste             |   |
|  | ...                                       |   |
|  +-------------------------------------------+   |
|                                                  |
|  +-------------------------------------------+   |
|  | Acoes                                     |   |
|  | [Comparar] [Voltar] [Ver Anuncio]         |   |
|  +-------------------------------------------+   |
|                                                  |
+--------------------------------------------------+
|  Footer                                          |
+--------------------------------------------------+
|  [Chat IA Widget - canto inferior direito]       |
+--------------------------------------------------+
```

---

## Estados de Loading

Durante o carregamento da analise IA:
- Skeleton para cada secao
- Animacao de progresso
- Texto informativo: "Analisando veiculo com IA..."

---

## Tratamento de Erros

1. **Veiculo nao encontrado**: Redirecionar para `/buscar` com toast
2. **Erro na API**: Mostrar card de erro com botao "Tentar novamente"
3. **Timeout**: Mostrar analise parcial se disponivel

---

## Seguranca

- Dados do veiculo sao armazenados apenas em `sessionStorage` (nao persiste)
- Edge function valida estrutura do veiculo
- Sem dados sensiveis expostos

---

## Resultado Esperado

| Antes | Depois |
|-------|--------|
| Botao "Ver Analise" sem acao | Abre pagina dedicada |
| Sem analise detalhada | Analise completa por IA |
| Chat generico | Chat contextualizado ao veiculo |
| Sem checklist | Checklist interativo de inspecao |
