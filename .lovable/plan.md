
# Correção: Exibição de Imagens e Links Diretos nos Resultados

## Diagnóstico do Problema

Após análise dos logs da Edge Function `search-vehicles`, identifiquei a causa raiz:

| Campo | Esperado | Retornado pela API |
|-------|----------|-------------------|
| imageUrl | URL da foto real | `null` (sempre) |
| sourceUrl | Link do anúncio específico | URL de listagem genérica |
| mileage | Quilometragem | `null` (frequentemente) |

**Causa**: O Perplexity (modelo Sonar) é uma IA de busca que analisa texto/snippets dos resultados, mas **não é um web scraper**. Ele não consegue:
- Extrair URLs de imagens das páginas
- Acessar URLs específicas de anúncios individuais
- Extrair dados estruturados como quilometragem de cada anúncio

## Solução Proposta

Como solução imediata sem necessidade de integrar novo serviço:

### 1. Melhorar o Placeholder Visual

Em vez do emoji de carro, criar um placeholder informativo com:
- Marca/Modelo/Ano destacados
- Cores baseadas na marca do veículo
- Ícone estilizado do tipo de veículo

### 2. Refinar o Prompt do Perplexity

Ajustar o prompt para:
- Priorizar busca em páginas de anúncios específicos (não listagens)
- Solicitar formato de URL mais específico (ex: `/anuncio/123456`)
- Usar o formato de pesquisa avançado do Perplexity (`search_recency_filter`)

### 3. Tratar mileage null

Quando a quilometragem não for informada:
- Exibir "Km não informada" em vez de "0 km"
- Adicionar isso como um alerta de risco

### 4. Melhorar Feedback Visual

- Indicar claramente que a imagem não está disponível
- Tornar o botão de link externo mais proeminente
- Adicionar tooltip explicando que o usuário pode ver fotos no site original

---

## Arquivos a Modificar

| Arquivo | Mudança |
|---------|---------|
| `src/components/VehicleCard.tsx` | Melhorar placeholder, tratar mileage null, destacar botão de link externo |
| `supabase/functions/search-vehicles/index.ts` | Refinar prompt para buscar URLs mais específicas |

---

## Detalhes Técnicos

### VehicleCard.tsx - Novo Placeholder

```
Mudanças:
1. Substituir emoji por componente visual estilizado
2. Adicionar mensagem "Clique para ver fotos no anúncio original"
3. Tratar mileage === null || mileage === 0 como "Não informada"
4. Aumentar destaque do botão de link externo
```

### search-vehicles/index.ts - Prompt Refinado

```
Mudanças no prompt:
1. Solicitar explicitamente URLs no formato de anúncio individual
2. Usar search_recency_filter: "month" para anúncios recentes
3. Instruir a IA a extrair o ID do anúncio quando visível
4. Adicionar exemplos de URLs esperadas:
   - iCarros: /comprar/cidade/marca/modelo/ano/d12345678
   - OLX: /autos-e-pecas/carros/...123456789
   - Webmotors: /comprar/marca/modelo/versao/id
```

---

## Limitações Conhecidas

Mesmo com as melhorias, a limitação fundamental permanece: **o Perplexity não é um scraper**. 

Para uma solução completa com imagens reais, seria necessário:
- Integrar um serviço de scraping (ex: Firecrawl)
- Usar APIs oficiais das plataformas (quando disponíveis)

Esta implementação foca em melhorar a experiência com os dados disponíveis e deixar claro para o usuário como acessar as fotos reais.
