

# Correção: Busca de Veículos Retornando 0 Resultados

## Diagnóstico do Problema

Os logs mostram claramente:
```
Searching with query: carros usados à venda Brasil Civic
Perplexity response: { "vehicles": [] }
Found 0 vehicles from Perplexity
```

**Causa raiz**: A API Perplexity (modelo Sonar) não faz scraping de páginas. Ela apenas analisa snippets de texto dos resultados de busca - que são artigos sobre lançamentos (Civic 2026) e tabelas FIPE, não anúncios individuais de carros usados.

## Solução: Usar Firecrawl como Fonte Primária

Inverter a estratégia: em vez de Perplexity → Firecrawl, usar **Firecrawl diretamente** para fazer scraping das páginas de listagem dos classificados.

### Novo Fluxo de Busca

```text
1. Usuário digita: marca, modelo, filtros
          ↓
2. Edge Function monta URLs de busca nas plataformas:
   - iCarros: https://www.icarros.com.br/comprar/brasil/honda/civic
   - Webmotors: https://www.webmotors.com.br/carros/.../
          ↓
3. Firecrawl faz scraping dessas páginas de LISTAGEM
          ↓
4. Extrai: cards de anúncios com título, preço, km, local, link direto, imagem
          ↓
5. Opcionalmente: usa Perplexity para análise de risco de cada anúncio
          ↓
6. Retorna lista completa para o frontend
```

---

## Arquivos a Modificar

| Arquivo | Mudança |
|---------|---------|
| `supabase/functions/search-vehicles/index.ts` | Reescrever para usar Firecrawl como fonte primária |

---

## Implementação Técnica

### 1. Construir URLs de Busca nos Classificados

Para cada plataforma, montar a URL de busca correta:

```
iCarros:
https://www.icarros.com.br/comprar/brasil/{marca}/{modelo}

Webmotors:
https://www.webmotors.com.br/carros/estoque/?marca1={marca}&modelo1={modelo}

OLX:
https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios?q={marca}+{modelo}
```

### 2. Scraping das Páginas de Listagem

Usar Firecrawl para extrair os cards de anúncios de cada página:

```typescript
// Schema para extrair lista de anúncios
{
  type: "object",
  properties: {
    listings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          price: { type: "number" },
          mileage: { type: "number" },
          year: { type: "number" },
          location: { type: "string" },
          imageUrl: { type: "string" },
          directUrl: { type: "string" }
        }
      }
    }
  }
}
```

### 3. Análise de Risco com Perplexity (Opcional)

Após obter os anúncios reais, usar Perplexity apenas para análise:
- Comparar preço com tabela FIPE
- Identificar alertas de risco
- Gerar highlights positivos

### 4. Fallback para Diferentes Plataformas

Ordem de prioridade:
1. iCarros (estrutura mais limpa para scraping)
2. Webmotors
3. OLX (se necessário mais resultados)

---

## Fluxo Detalhado do Código

```text
1. Receber: brand, model, yearMin, yearMax, state, priceMax

2. Construir URL iCarros:
   base = "https://www.icarros.com.br/comprar"
   if state: base += `/${state.toLowerCase()}`
   else: base += "/brasil"
   base += `/${brand.toLowerCase()}/${model.toLowerCase()}`
   if yearMin: base += `?anoini=${yearMin}`
   if yearMax: base += `&anofim=${yearMax}`

3. Chamar Firecrawl:
   - URL: url construída acima
   - formato: json
   - schema: extração de lista de anúncios
   - prompt: "Extraia todos os anúncios de carros desta página..."

4. Para cada anúncio extraído:
   - Gerar ID único
   - Calcular score básico
   - Adicionar alertas padrão

5. Retornar lista para o frontend
```

---

## Exemplo de Resposta Esperada

```json
{
  "vehicles": [
    {
      "id": "icarros-d55261192",
      "brand": "Honda",
      "model": "Civic",
      "year": 2019,
      "price": 98900,
      "mileage": 45000,
      "location": "Joinville, SC",
      "imageUrl": "https://img.icarros.com/...",
      "score": 7.5,
      "alerts": ["Verificar histórico de manutenção"],
      "highlights": ["Preço na média do mercado"],
      "sourceUrl": "https://www.icarros.com.br/comprar/joinville-sc/honda/civic/2019/d55261192",
      "sourcePlatform": "iCarros"
    }
  ]
}
```

---

## Tratamento de Erros

| Cenário | Ação |
|---------|------|
| Firecrawl falha | Tentar próxima plataforma |
| Nenhum anúncio encontrado | Retornar lista vazia com mensagem amigável |
| Rate limit | Cachear resultados por 5 minutos |

---

## Limitações

- Dependência do Firecrawl funcionar corretamente
- Sites podem mudar estrutura HTML
- Pode haver delay de 3-5 segundos por plataforma

---

## Próximos Passos após Aprovação

1. Reescrever a Edge Function `search-vehicles` com novo fluxo
2. Testar busca por "Honda Civic" para validar
3. Expandir para outras plataformas se necessário

