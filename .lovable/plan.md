
# Integração com Firecrawl para Web Scraping de Anúncios Veiculares

## Problema Identificado

A API do Perplexity (modelo Sonar) é uma IA de busca textual que **não consegue**:
- Extrair URLs reais de imagens dos anúncios
- Acessar páginas individuais para obter dados estruturados
- Retornar URLs diretas para anúncios específicos

Como resultado, os campos `imageUrl` e `sourceUrl` retornam `null` ou URLs genéricas.

## Solução: Integrar Firecrawl para Web Scraping

O Firecrawl é um serviço de web scraping disponível como conector que permite extrair dados estruturados das páginas reais de anúncios.

### Fluxo de Busca Atualizado

```text
1. Usuário faz busca com filtros
          ↓
2. Edge Function usa Perplexity para identificar anúncios relevantes
          ↓
3. Para cada anúncio, Firecrawl faz scraping da página real
          ↓
4. Extrai: imagem principal, preço, km, localização, URL direta
          ↓
5. Retorna dados completos para o frontend
```

---

## Arquivos a Criar/Modificar

| Arquivo | Ação |
|---------|------|
| `supabase/functions/search-vehicles/index.ts` | Integrar Firecrawl após busca Perplexity |
| `src/components/VehicleCard.tsx` | Tratar melhor ausência de imagem |

---

## Implementação Técnica

### 1. Conectar Firecrawl

Primeiro passo: conectar o serviço Firecrawl ao projeto para disponibilizar a chave de API.

### 2. Atualizar Edge Function search-vehicles

**Mudanças principais:**

```
A) Obter URLs de listagem via Perplexity
   - Manter busca atual que retorna URLs de páginas de listagem

B) Para cada URL retornada, fazer scraping com Firecrawl
   - Usar formato 'json' com schema para extrair dados estruturados
   - Extrair: imageUrl, price, mileage, location, directUrl

C) Schema de extração Firecrawl:
   {
     "imageUrl": "URL da primeira imagem do anúncio",
     "price": "Preço do veículo",
     "mileage": "Quilometragem",
     "location": "Cidade/Estado",
     "directUrl": "URL canônica do anúncio"
   }
```

### 3. Otimizações

```
- Limitar scraping a 6 anúncios por busca (evitar lentidão)
- Executar scraping em paralelo (Promise.all)
- Cache de resultados (opcional, fase futura)
- Fallback para dados do Perplexity se scraping falhar
```

### 4. Melhorar VehicleCard

```
- Adicionar estado de loading para imagem
- Melhorar placeholder quando imagem não carrega
- Mostrar origem da imagem (quando disponível)
```

---

## Exemplos de URLs a Extrair

| Plataforma | Formato URL Esperado |
|------------|---------------------|
| iCarros | `https://www.icarros.com.br/comprar/cidade-uf/marca/modelo/ano/dXXXXXXXX` |
| OLX | `https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios/...` |
| Webmotors | `https://www.webmotors.com.br/comprar/marca/modelo/...` |
| Kavak | `https://www.kavak.com/br/comprar-auto/...` |

---

## Código da Edge Function Atualizada

```typescript
// Estrutura geral
1. Receber parâmetros de busca
2. Buscar com Perplexity → obter lista de URLs de anúncios
3. Para cada URL:
   - Chamar Firecrawl scrape com schema JSON
   - Extrair imageUrl, preço, km, localização
4. Combinar dados e retornar
```

### Schema Firecrawl para Extração

```json
{
  "type": "object",
  "properties": {
    "imageUrl": {
      "type": "string",
      "description": "URL da imagem principal do veículo"
    },
    "price": {
      "type": "number",
      "description": "Preço em reais"
    },
    "mileage": {
      "type": "number",
      "description": "Quilometragem em km"
    },
    "location": {
      "type": "string",
      "description": "Cidade e estado"
    },
    "title": {
      "type": "string",
      "description": "Título do anúncio"
    }
  }
}
```

---

## Tratamento de Erros

| Cenário | Ação |
|---------|------|
| Firecrawl não configurado | Usar apenas dados do Perplexity |
| Scraping falha para uma URL | Manter dados parciais do Perplexity |
| Imagem não encontrada | Mostrar placeholder estilizado |
| URL não encontrada | Ocultar botão de link externo |

---

## Limitações e Considerações

- **Tempo de resposta**: Scraping adiciona latência (~2-5s por página)
- **Rate limits**: Firecrawl tem limites de requisições
- **Custo**: Cada scrape consome créditos do Firecrawl
- **Disponibilidade**: Sites podem bloquear scraping (raro com Firecrawl)

---

## Próximos Passos

1. **Conectar Firecrawl** ao projeto
2. **Criar edge function auxiliar** para scraping individual
3. **Atualizar search-vehicles** para usar Firecrawl
4. **Testar busca completa** com imagens reais
