
# Melhorias na Busca Veicular: Fotos Reais + IA Conversacional

## Visão Geral

Duas melhorias principais na página de busca de veículos:
1. **Fotos reais dos anúncios** com link direto para o anúncio original
2. **Chat com IA** para perguntas e sugestões proativas sobre o veículo

---

## Parte 1: Fotos Reais e Link para Anúncio Original

### Mudanças no Backend (Edge Function)

**Arquivo**: `supabase/functions/search-vehicles/index.ts`

O prompt enviado ao Perplexity será atualizado para:
- Solicitar explicitamente a URL da imagem principal do anúncio
- Garantir retorno do `sourceUrl` (link do anúncio original)
- Incluir campo `sourcePlatform` (OLX, Webmotors, iCarros, etc.)

```
Mudanças no schema JSON retornado:
{
  "imageUrl": "URL real da foto do anúncio",
  "sourceUrl": "URL do anúncio original na plataforma",
  "sourcePlatform": "OLX | Webmotors | iCarros | ..."
}
```

### Mudanças no Frontend

**Arquivo**: `src/components/VehicleCard.tsx`

- Exibir imagem real do veículo (já suportado, apenas precisa receber URL válida)
- Tornar a imagem clicável para abrir o anúncio original
- Adicionar badge indicando a plataforma de origem (OLX, Webmotors)
- Manter fallback visual (emoji de carro) quando não houver imagem

---

## Parte 2: Chat com IA Conversacional

### Novo Componente de Chat

**Novo arquivo**: `src/components/VehicleAIChat.tsx`

Widget de chat flutuante ou integrado ao lado dos resultados que permite:
- **Perguntas do usuário** sobre os veículos encontrados
- **Sugestões proativas da IA** com informações relevantes

### Funcionalidades do Chat

| Tipo | Descrição |
|------|-----------|
| Problemas comuns | "O Honda Civic 2018 tem problemas conhecidos de suspensão..." |
| Custo de manutenção | "A manutenção média anual do Corolla é R$ 2.500..." |
| Custo de seguro | "Seguro estimado para seu perfil: R$ 200-350/mês" |
| Comparação rápida | "Entre os 3 que você selecionou, o Civic tem menor custo..." |
| Alertas específicos | "Atenção: o segundo anúncio tem preço 15% abaixo do mercado" |

### Nova Edge Function

**Novo arquivo**: `supabase/functions/vehicle-ai-chat/index.ts`

Endpoint para:
- Receber pergunta do usuário + contexto dos veículos encontrados
- Consultar Perplexity com prompt especializado em consultoria automotiva
- Retornar resposta + sugestões adicionais relevantes

### Integração na Página de Busca

**Arquivo**: `src/pages/SearchVehicles.tsx`

- Adicionar painel lateral ou bottom sheet com o chat
- Passar contexto dos veículos encontrados para a IA
- Mostrar sugestões iniciais quando houver resultados
- Permitir perguntas livres do usuário

---

## Estrutura de Dados Atualizada

### VehicleData (atualizado)

```typescript
interface VehicleData {
  id: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  location: string;
  imageUrl?: string;         // URL da foto real
  score: number;
  alerts: string[];
  highlights: string[];
  sourceUrl?: string;        // Link do anúncio original
  sourcePlatform?: string;   // Plataforma de origem
}
```

### Novo tipo para Chat

```typescript
interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface AISuggestion {
  title: string;
  description: string;
  type: 'warning' | 'info' | 'tip';
}
```

---

## Fluxo de Uso

```text
1. Usuário faz busca → Resultados aparecem com fotos reais
                     ↓
2. Card mostra imagem clicável → Abre anúncio original em nova aba
                     ↓
3. IA analisa resultados → Mostra sugestões proativas no chat
                     ↓
4. Usuário faz pergunta → IA responde com contexto dos veículos
```

---

## Arquivos a Criar/Modificar

| Arquivo | Ação |
|---------|------|
| `supabase/functions/search-vehicles/index.ts` | Modificar prompt para incluir URLs de imagem |
| `supabase/functions/vehicle-ai-chat/index.ts` | Criar nova Edge Function |
| `src/components/VehicleCard.tsx` | Adicionar clique na imagem + badge de plataforma |
| `src/components/VehicleAIChat.tsx` | Criar componente de chat |
| `src/pages/SearchVehicles.tsx` | Integrar chat e sugestões |
| `src/lib/api/vehicle-chat.ts` | Funções de API para o chat |

---

## Seção Técnica

### Prompt otimizado para Perplexity (busca com imagens)

O novo prompt solicitará:
- Buscar anúncios com imagens disponíveis
- Extrair URL da primeira imagem do anúncio
- Garantir que sourceUrl seja a URL real do anúncio

### Prompt para Chat IA

O chat receberá contexto:
- Lista de veículos encontrados
- Histórico da conversa
- Pergunta do usuário

Responderá com:
- Resposta direta à pergunta
- Sugestões adicionais relevantes
- Alertas de risco quando aplicável

### Tratamento de Erros

- Fallback para placeholder quando imagem não carregar
- Timeout de 30s para respostas do chat
- Cache local de sugestões já geradas
