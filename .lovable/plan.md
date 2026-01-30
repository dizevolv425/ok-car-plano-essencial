
# Plano: Redesign Visual da Pagina de Analise

## Visao Geral

Transformar a interface atual das tabs de Riscos, Problemas, Custos e Seguro em um layout moderno, dinamico e profissional, mantendo todas as informacoes existentes mas elevando significativamente a hierarquia visual e usabilidade.

---

## Diagnostico do Layout Atual

| Aspecto | Problema Identificado |
|---------|----------------------|
| Tabs | Compactas, sem destaque visual para o conteudo ativo |
| Cards de conteudo | Layout "chapado", apenas Markdown renderizado sem estrutura |
| Hierarquia | Todas as informacoes parecem ter o mesmo peso visual |
| Espacamento | Denso, sem respiro entre secoes |
| Indicadores visuais | Ausencia de badges de criticidade ou status |
| Responsividade | Basica, nao otimizada para diferentes tamanhos |

---

## Novas Estruturas Visuais Propostas

### 1. Header Visual por Secao

Cada tab tera um header visual distintivo com:
- Icone grande em destaque com background colorido
- Titulo principal e subtitulo explicativo
- Badge de status geral (ex: "3 alertas", "Custo medio")

```text
+----------------------------------------------------------+
|  [Icon]   ANALISE DE RISCOS                              |
|           Avaliacao detalhada de sinais de alerta        |
|                                          [Badge: 3 alertas]
+----------------------------------------------------------+
```

### 2. Cards de Insight com Criticidade

Em vez de apenas Markdown corrido, organizar em cards individuais:

```text
+------------------------+  +------------------------+
|  [!] ALERTA            |  |  [i] INFORMACAO        |
|  Preco abaixo mercado  |  |  Quilometragem ok      |
|  R$ 15k abaixo media   |  |  Compativel com ano    |
|  [Ver detalhes]        |  |                        |
+------------------------+  +------------------------+
```

### 3. Grid Responsivo

Desktop: 2-3 colunas lado a lado
Tablet: 2 colunas
Mobile: 1 coluna empilhada

### 4. Indicadores Visuais de Nivel

| Nivel | Cor | Uso |
|-------|-----|-----|
| Critico | Vermelho | Riscos altos, problemas graves |
| Atencao | Amarelo | Alertas moderados |
| Positivo | Verde | Pontos favoraveis |
| Neutro | Azul | Informacoes gerais |

---

## Reestruturacao por Secao

### Secao: Riscos

**Layout Novo:**
```text
+------------------------------------------------------------------+
|  [AlertTriangle]  ANALISE DE RISCOS                              |
|                   Avaliacao de confiabilidade do anuncio         |
+------------------------------------------------------------------+

+-- Cards de Risco --+     +-- Cards de Risco --+
| CRITICO            |     | ATENCAO            |
| [Badge Vermelho]   |     | [Badge Amarelo]    |
| Preco muito baixo  |     | Fotos insuficientes|
| Diferenca de R$ 20k|     | Apenas 3 fotos     |
+--------------------+     +--------------------+

+-- Resumo de Riscos --+
| Score: 6.5/10 | 2 criticos | 1 atencao | 3 ok |
+--------------------+
```

**Melhorias:**
- Agrupamento por criticidade (critico, atencao, positivo)
- Cards individuais com nivel visual
- Resumo numerico de riscos

### Secao: Problemas

**Layout Novo:**
```text
+------------------------------------------------------------------+
|  [Wrench]  PROBLEMAS COMUNS DO MODELO                            |
|            Baseado em dados de proprietarios e mecanicos         |
+------------------------------------------------------------------+

+-- Categoria: Motor --+
| [!] Correia dentada  | Custo: R$ 800-1.200  | Freq: Alta |
| [!] Sensor MAP       | Custo: R$ 300-500    | Freq: Media|
+-----------------------+

+-- Categoria: Suspensao --+
| [i] Buchas            | Custo: R$ 400-600   | Freq: Normal|
+---------------------------+

+-- Recalls Conhecidos --+
| [Badge] Recall 2019   | Airbag - Verificado |
+-------------------------+
```

**Melhorias:**
- Organizacao por categoria (Motor, Suspensao, Eletrica)
- Indicador de frequencia e custo estimado
- Secao separada para Recalls

### Secao: Custos

**Layout Novo:**
```text
+------------------------------------------------------------------+
|  [DollarSign]  CUSTO DE MANUTENCAO ESTIMADO                      |
|                Projecao anual baseada no modelo e ano            |
+------------------------------------------------------------------+

+-- Resumo de Custos --+
| CUSTO ANUAL ESTIMADO |
|     R$ 4.500 - 6.200 |
| [Comparado: Medio]   |
+-----------------------+

+-- Detalhamento --+
| Revisao programada      | R$ 800/ano   | [Badge: Obrigatorio] |
| Pecas de desgaste       | R$ 1.200/ano | [Badge: Estimado]    |
| Imprevistos             | R$ 1.500/ano | [Badge: Reserva]     |
+-------------------------------------------------------------+

+-- Comparativo Segmento --+
| Este modelo: R$ 5.350    |
| Media segmento: R$ 4.800 |
| [Barra visual comparativa]
+---------------------------+
```

**Melhorias:**
- Destaque para custo total anual
- Detalhamento em tabela organizada
- Comparativo visual com segmento

### Secao: Seguro

**Layout Novo:**
```text
+------------------------------------------------------------------+
|  [Shield]  ESTIMATIVA DE SEGURO                                  |
|            Valores aproximados para perfil padrao                |
+------------------------------------------------------------------+

+-- Faixa de Preco --+
| SEGURO ANUAL       |
| R$ 2.800 - 4.500   |
| [Badge: Medio]     |
+--------------------+

+-- Fatores que Influenciam --+
| [+] Ano recente         | Reduz premio   |
| [-] Modelo visado       | Aumenta premio |
| [=] Regiao              | Neutro         |
+-----------------------------+

+-- Dicas para Economizar --+
| - Rastreador pode reduzir 15% |
| - Franquia maior reduz 20%    |
+-------------------------------+
```

**Melhorias:**
- Destaque visual para faixa de preco
- Lista de fatores com impacto visual
- Secao de dicas praticas

---

## Componentes Novos a Criar

| Componente | Descricao |
|------------|-----------|
| `InsightCard` | Card com nivel de criticidade, icone e conteudo |
| `SectionHeader` | Header visual para cada secao |
| `CostSummary` | Card de resumo de custos com barra comparativa |
| `FactorList` | Lista de fatores com indicadores +/-/= |

---

## Arquivos a Modificar

| Arquivo | Mudanca |
|---------|---------|
| `src/pages/VehicleAnalysis.tsx` | Refatorar layout das tabs |
| `src/components/InsightCard.tsx` | Novo componente para cards de insight |
| `src/components/SectionHeader.tsx` | Novo componente para headers de secao |

---

## Melhorias de Estilo CSS

### Novas Classes Utilitarias

```css
/* Cards com nivel de criticidade */
.insight-card-critical { border-left: 4px solid hsl(var(--destructive)); }
.insight-card-warning { border-left: 4px solid hsl(var(--warning)); }
.insight-card-success { border-left: 4px solid hsl(var(--success)); }
.insight-card-info { border-left: 4px solid hsl(var(--primary)); }

/* Header de secao */
.section-header { 
  background: linear-gradient(to right, hsl(var(--muted)), transparent);
}
```

---

## Grid Responsivo

```text
Desktop (>1024px):
+------------+  +------------+  +------------+
|   Card 1   |  |   Card 2   |  |   Card 3   |
+------------+  +------------+  +------------+

Tablet (768-1024px):
+------------+  +------------+
|   Card 1   |  |   Card 2   |
+------------+  +------------+
|   Card 3   |
+------------+

Mobile (<768px):
+------------+
|   Card 1   |
+------------+
|   Card 2   |
+------------+
|   Card 3   |
+------------+
```

---

## Tipografia Melhorada

| Elemento | Antes | Depois |
|----------|-------|--------|
| Titulo de secao | text-lg font-semibold | text-xl font-bold tracking-tight |
| Subtitulo | Ausente | text-sm text-muted-foreground |
| Label de card | text-sm | text-xs uppercase tracking-wide |
| Valor destaque | text-base | text-2xl font-bold |

---

## Implementacao Tecnica

### Estrutura do InsightCard

```typescript
interface InsightCardProps {
  level: "critical" | "warning" | "success" | "info";
  title: string;
  description: string;
  details?: string;
  metric?: { label: string; value: string };
}
```

### Estrutura do SectionHeader

```typescript
interface SectionHeaderProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  badge?: { label: string; variant: "success" | "warning" | "danger" };
}
```

---

## Parsing do Markdown para Cards

A IA retorna Markdown estruturado. Vamos criar um parser que:
1. Identifica secoes pelo cabecalho (## ou ###)
2. Extrai pontos criticos vs informativos
3. Renderiza em cards separados mantendo a formatacao

```typescript
function parseAnalysisMarkdown(markdown: string): AnalysisSection[] {
  // Divide por ## headers
  // Identifica keywords de risco (ALERTA, ATENCAO, CRITICO)
  // Retorna array de secoes estruturadas
}
```

---

## Resultado Visual Esperado

| Antes | Depois |
|-------|--------|
| Markdown corrido sem estrutura | Cards organizados por criticidade |
| Tabs simples | Headers visuais ricos |
| Hierarquia plana | Destaque claro para informacoes importantes |
| Espacamento denso | Respiro visual com gap-6 |
| Sem indicadores de nivel | Badges e bordas coloridas |
| Layout estatico | Grid responsivo fluido |

---

## Resumo das Principais Melhorias

1. **Agrupamento por criticidade** - Riscos organizados visualmente por gravidade
2. **Cards estruturados** - Informacoes em blocos bem definidos com bordas e sombras
3. **Headers de secao** - Cada tab com header visual distintivo
4. **Indicadores de status** - Badges coloridos para niveis de alerta
5. **Comparativos visuais** - Barras e graficos simples para custos
6. **Grid responsivo** - Layout adaptado para desktop, tablet e mobile
7. **Tipografia hierarquica** - Titulos, subtitulos e detalhes bem diferenciados
