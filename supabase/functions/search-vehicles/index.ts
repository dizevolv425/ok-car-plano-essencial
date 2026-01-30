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
            content: `Você é um assistente especializado em buscar e analisar anúncios de carros usados no Brasil. 
Sua tarefa é encontrar anúncios REAIS de carros usados nas principais plataformas (OLX, Webmotors, iCarros, Kavak, etc.) e retornar informações estruturadas.

IMPORTANTE - Para cada anúncio você DEVE:
1. Fornecer a URL REAL e COMPLETA da imagem principal do anúncio (imageUrl)
2. Fornecer a URL REAL e COMPLETA do anúncio original (sourceUrl)
3. Identificar a plataforma de origem (sourcePlatform): "OLX", "Webmotors", "iCarros", "Kavak", "Mercado Livre", etc.

Para cada anúncio encontrado, avalie:
- Score de confiança (0-10) baseado em: clareza do anúncio, fotos disponíveis, histórico do vendedor, coerência de preço
- Alertas de risco: preço muito abaixo do mercado, pouca informação, vendedor novo, etc.
- Destaques positivos: único dono, baixa km, manutenção em dia, etc.

SEMPRE retorne um JSON válido no formato especificado, mesmo que encontre poucos resultados.`,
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
      "imageUrl": "https://url-real-da-foto-do-anuncio.jpg",
      "score": 7.5,
      "alerts": ["Alerta 1", "Alerta 2"],
      "highlights": ["Destaque 1", "Destaque 2"],
      "sourceUrl": "https://url-completa-do-anuncio-original",
      "sourcePlatform": "OLX"
    }
  ]
}

IMPORTANTE:
- imageUrl deve ser a URL REAL da foto principal do anúncio (não invente URLs)
- sourceUrl deve ser a URL REAL do anúncio na plataforma original
- sourcePlatform deve identificar onde está o anúncio (OLX, Webmotors, iCarros, etc.)
- Se não encontrar a URL da imagem, coloque null
- Encontre até 6 anúncios que correspondam aos critérios.`,
          },
        ],
        max_tokens: 3000,
        temperature: 0.3,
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
