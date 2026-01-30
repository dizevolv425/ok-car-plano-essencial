
# 🚗 OK Car — Plano de Implementação Completo

## Visão Geral
Plataforma de consultoria automotiva por IA que protege compradores de carros usados. O usuário analisa anúncios, compara veículos, consulta placas e recebe dossiês confiáveis — pagando por consulta (Stripe) ou assinatura mensal.

---

## 📋 Fase 1: Fundamentos e Design System

### Identidade Visual
- **Paleta**: Azul marinho (#1A2B48) como base, Verde esmeralda (#2ECC71) para confirmações, Amarelo (#F1C40F) para alertas
- **Tipografia**: Hierarquia clara com H1/H2/H3, line-height 1.5, frases curtas
- **Personalidade**: Consultor calmo e confiável — sem marketing agressivo

### Componentes Base
- Sistema de Cards reutilizáveis (anúncios, comparativos, relatórios)
- Velocímetro de Risco (score visual semicircular)
- Badges de alerta e confiança
- Estados de loading explicativos ("Analisando anúncios...")

---

## 📋 Fase 2: Estrutura de Páginas e Navegação

### Páginas Principais
1. **Home** — Explicação do valor + CTAs para as 3 ações principais
2. **Buscar Veículos** — Filtros (marca, modelo, ano, localização) + lista de anúncios
3. **Comparar Veículos** — Até 3 veículos lado a lado, comparando preço, quilometragem, consumo médio de combustível e nível de demanda de manutenção após compra, com base em um comparativo do que as pessoas dizem sobre o modelo (com base no perplexity)
4. **Consultar Placa** — Campo único + análise de histórico
5. **Relatório** — Dossiê completo com scores e recomendações
6. **Conta/Assinatura** — Planos, histórico, dados do usuário
7. **Ajuda/IA** — Chat flutuante opcional

### Navegação
- Menu no topo com acesso direto às funcionalidades
- Fluxo sem login obrigatório (permite explorar antes de pagar)
- Breadcrumbs para orientação

---

## 📋 Fase 3: Backend com Lovable Cloud + Supabase

### Estrutura do Banco de Dados
- **Tabela profiles**: Dados básicos do usuário
- **Tabela user_roles**: Papéis (visitante, avulso, assinante, admin)
- **Tabela vehicles**: Marca, modelo, ano, valor FIPE, defeitos crônicos
- **Tabela listings**: Anúncios encontrados com score de confiança
- **Tabela queries**: Histórico de consultas por usuário
- **Tabela payments**: Pagamentos via Stripe (avulsos e assinaturas)

### Autenticação
- Login por email/senha e Google Sign-in
- Diferentes níveis de acesso baseados no tipo de usuário

---

## 📋 Fase 4: Busca Inteligente com Perplexity AI

### Fluxo de Busca
1. Usuário insere: marca, modelo, ano, raio geográfico
2. Edge Function consulta Perplexity AI com prompt otimizado
3. IA busca em múltiplos marketplaces e consolida resultados
4. Dados normalizados: preço, km, localização, texto do anúncio

### Análise Inteligente de Anúncios
- **Score de Confiança (0-10)** — baseado em análise semântica
- **Alertas de Risco** — palavras-chave suspeitas identificadas
- **Destaques Positivos** — pontos fortes do anúncio
- **Coerência** — preço vs FIPE, km vs ano

---

## 📋 Fase 5: Comparativo de Veículos

### Funcionalidades
- Seleção de até 3 veículos para comparação
- Exibição lado a lado com métricas-chave
- Destaque automático: ✅ Melhor custo-benefício | ⚠️ Atenção | 🚨 Alto risco
- Decisão visual em menos de 10 segundos

---

## 📋 Fase 6: Consulta por Placa

### Fluxo
1. Campo único para inserção da placa
2. Validação de formato (padrão brasileiro)
3. Consulta a fontes de histórico veicular via IA
4. Análise de risco e coerência com anúncio/preço
5. Resultado resumido + detalhes expansíveis

---

## 📋 Fase 7: Pagamentos com Stripe

### Modelo Pay-per-Use
- Consulta de anúncio: pagamento unitário
- Consulta por placa: pagamento unitário
- Relatório completo: pagamento unitário

### Modelo Assinatura
- Consultas mensais incluídas
- Comparativos ilimitados
- Histórico salvo
- IA conversacional sempre ativa
- Prioridade em novas features

### Fluxo de Pagamento
1. Usuário seleciona ação (busca, comparativo, placa)
2. Se não assinante → checkout Stripe
3. Webhook confirma pagamento
4. Relatório liberado imediatamente

---

## 📋 Fase 8: Relatórios Visuais

### Estrutura do Relatório
- **Resumo Executivo** — Conclusão em 1 parágrafo
- **Score Visual** — Velocímetro de risco
- **Alertas e Destaques** — Cards coloridos (verde/amarelo/vermelho)
- **Recomendações** — Próximos passos claros
- **Opção de salvar/compartilhar** — PDF ou link

---

## 📋 Fase 9: IA Conversacional (Opcional)

### Implementação
- Assistente flutuante (widget no canto)
- Contexto automático: última busca, comparações, relatório atual
- Funções: explicar relatórios, responder dúvidas, sugerir próximos passos

### Tom da IA
- Profissional, neutra, didática
- Nunca promessas absolutas ("100% seguro")
- Nunca interrompe o fluxo principal

---

## 🎯 Entregáveis do MVP

| Funcionalidade | Descrição |
|----------------|-----------|
| Home atrativa | Valor claro em 5 segundos |
| Busca funcional | Resultados reais via Perplexity |
| Análise por IA | Score + alertas para cada anúncio |
| Comparativo visual | Decisão rápida entre opções |
| Consulta por placa | Verificação de histórico |
| Pagamentos Stripe | Pay-per-use e assinatura |
| Relatórios bonitos | Profissional e compartilhável |
| IA assistente | Ajuda opcional sem atrapalhar |

---

## ✅ Critérios de Sucesso

- Usuário entende o resultado sem explicação externa
- Confiança maior do que classificado tradicional
- Pagamento parece justo pelo valor entregue
- Usuário quer rodar uma segunda consulta
