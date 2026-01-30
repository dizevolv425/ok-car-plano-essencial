import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { brand, model, yearMin, yearMax, state, priceMax } = await req.json();

    const PERPLEXITY_API_KEY = Deno.env.get("PERPLEXITY_API_KEY");
    if (!PERPLEXITY_API_KEY) {
      console.error("PERPLEXITY_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "API not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build search query
    let searchQuery = `carros usados à venda Brasil`;
    if (brand) searchQuery += ` ${brand}`;
    if (model) searchQuery += ` ${model}`;
    if (yearMin && yearMax) {
      searchQuery += ` ano ${yearMin} a ${yearMax}`;
    } else if (yearMin) {
      searchQuery += ` ano a partir de ${yearMin}`;
    } else if (yearMax) {
      searchQuery += ` ano até ${yearMax}`;
    }
    if (state) searchQuery += ` estado ${state}`;
    if (priceMax) searchQuery += ` até R$ ${priceMax.toLocaleString("pt-BR")}`;

    console.log("Searching with query:", searchQuery);

    const response = await fetch("https://api.perplexity.ai/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${PERPLEXITY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "sonar",
        messages: [
          {
            role: "system",
            content: `Você é um assistente especializado em buscar anúncios de carros usados no Brasil.
Sua tarefa é encontrar anúncios REAIS de carros usados nas principais plataformas e retornar informações estruturadas.

MUITO IMPORTANTE - URLs:
1. sourceUrl DEVE ser a URL ESPECÍFICA do anúncio individual, NÃO uma URL de busca genérica.
   Exemplos de URLs CORRETAS:
   - iCarros: https://www.icarros.com.br/comprar/cidade-uf/marca/modelo/ano/d12345678
   - OLX: https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios/marca/modelo/123456789
   - Webmotors: https://www.webmotors.com.br/comprar/marca/modelo/versao/id-12345
   - Kavak: https://www.kavak.com/br/comprar/marca-modelo-ano-12345
   
   URLs INCORRETAS (não use):
   - https://www.icarros.com.br/comprar/busca (URL de busca)
   - https://www.olx.com.br/autos-e-pecas/carros (URL de listagem)

2. imageUrl: Se você conseguir identificar a URL da imagem, inclua. Se não tiver certeza, coloque null.

3. Para cada anúncio, avalie:
   - Score de confiança (0-10) baseado em: clareza do anúncio, fotos disponíveis, histórico do vendedor
   - Alertas de risco: preço muito abaixo do mercado, pouca informação, vendedor novo
   - Destaques positivos: único dono, baixa km, manutenção em dia

SEMPRE retorne um JSON válido no formato especificado.`,
          },
          {
            role: "user",
            content: `Busque anúncios de carros usados com os seguintes critérios: ${searchQuery}

Retorne APENAS um JSON válido no seguinte formato, sem texto adicional:
{
  "vehicles": [
    {
      "id": "unique-id",
      "brand": "Marca",
      "model": "Modelo",
      "year": 2020,
      "price": 85000,
      "mileage": 45000,
      "location": "Cidade, Estado",
      "imageUrl": null,
      "score": 7.5,
      "alerts": ["Alerta 1"],
      "highlights": ["Destaque 1"],
      "sourceUrl": "https://url-especifica-do-anuncio-individual",
      "sourcePlatform": "iCarros"
    }
  ]
}

IMPORTANTE:
- sourceUrl DEVE ser a URL ESPECÍFICA do anúncio (com ID único), não URL de busca
- sourcePlatform deve identificar a plataforma (OLX, Webmotors, iCarros, Kavak, Mercado Livre)
- Se não encontrar mileage, coloque null
- Encontre até 6 anúncios reais que correspondam aos critérios`,
          },
        ],
        max_tokens: 3000,
        temperature: 0.3,
        search_recency_filter: "month",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Perplexity API error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Failed to search vehicles" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    console.log("Perplexity response:", content);

    // Extract JSON from response
    let vehicles = [];
    try {
      // Try to parse the entire response as JSON
      const parsed = JSON.parse(content);
      vehicles = parsed.vehicles || [];
    } catch {
      // Try to extract JSON from markdown code blocks
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          vehicles = parsed.vehicles || [];
        } catch (e) {
          console.error("Failed to parse JSON from code block:", e);
        }
      }
    }

    // Ensure each vehicle has valid fields
    vehicles = vehicles.map((v: any, idx: number) => ({
      ...v,
      id: v.id || `vehicle-${Date.now()}-${idx}`,
      score: typeof v.score === "number" ? v.score : 5,
      alerts: Array.isArray(v.alerts) ? v.alerts : [],
      highlights: Array.isArray(v.highlights) ? v.highlights : [],
      imageUrl: v.imageUrl || null,
      sourceUrl: v.sourceUrl || null,
      sourcePlatform: v.sourcePlatform || null,
    }));

    return new Response(
      JSON.stringify({ vehicles }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Search vehicles error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
