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
    const { plate } = await req.json();

    if (!plate) {
      return new Response(
        JSON.stringify({ error: "Plate is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const PERPLEXITY_API_KEY = Deno.env.get("PERPLEXITY_API_KEY");
    if (!PERPLEXITY_API_KEY) {
      console.error("PERPLEXITY_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "API not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Searching plate:", plate);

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
            content: `Você é um consultor especializado em análise de veículos no Brasil. 
Quando receber uma placa, você deve buscar informações públicas disponíveis sobre o veículo e fornecer uma análise de risco.

Avalie:
1. Dados básicos do veículo (marca, modelo, ano, cor, combustível)
2. Histórico disponível (multas, recalls, restrições)
3. Pontos positivos e alertas
4. Score de confiança (0-10)

Sempre retorne informações estruturadas em JSON válido.`,
          },
          {
            role: "user",
            content: `Analise o veículo com placa ${plate} no Brasil.

Retorne APENAS um JSON válido no seguinte formato, sem texto adicional:
{
  "result": {
    "plate": "${plate}",
    "brand": "Marca do veículo",
    "model": "Modelo do veículo",
    "year": 2020,
    "color": "Cor",
    "fuel": "Flex/Gasolina/Diesel/Elétrico",
    "state": "UF",
    "city": "Cidade",
    "score": 7.5,
    "alerts": ["Alerta 1", "Alerta 2"],
    "highlights": ["Destaque 1", "Destaque 2"],
    "history": [
      {
        "title": "Título do item do histórico",
        "description": "Descrição detalhada",
        "type": "success|warning|danger|info"
      }
    ],
    "recommendation": "Texto com a recomendação geral sobre o veículo"
  }
}

Forneça uma análise realista baseada nas informações disponíveis publicamente.`,
          },
        ],
        max_tokens: 1500,
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Perplexity API error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Failed to search plate" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    console.log("Perplexity response:", content);

    // Extract JSON from response
    let result = null;
    try {
      const parsed = JSON.parse(content);
      result = parsed.result || parsed;
    } catch {
      const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          result = parsed.result || parsed;
        } catch (e) {
          console.error("Failed to parse JSON from code block:", e);
        }
      }
    }

    // Ensure result has required fields
    if (result) {
      result = {
        plate: result.plate || plate,
        brand: result.brand || "Desconhecido",
        model: result.model || "Desconhecido",
        year: result.year || new Date().getFullYear(),
        color: result.color || "Não informado",
        fuel: result.fuel || "Não informado",
        state: result.state || "SP",
        city: result.city || "São Paulo",
        score: typeof result.score === "number" ? result.score : 5,
        alerts: Array.isArray(result.alerts) ? result.alerts : [],
        highlights: Array.isArray(result.highlights) ? result.highlights : [],
        history: Array.isArray(result.history) ? result.history : [],
        recommendation: result.recommendation || "Consulte um mecânico de confiança antes de finalizar a compra.",
      };
    }

    return new Response(
      JSON.stringify({ result }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Search plate error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
