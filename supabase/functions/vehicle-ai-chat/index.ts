import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface Vehicle {
  id: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  location: string;
  score: number;
  alerts: string[];
  highlights: string[];
  sourceUrl?: string;
  sourcePlatform?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, vehicles, conversationHistory } = await req.json();

    const PERPLEXITY_API_KEY = Deno.env.get("PERPLEXITY_API_KEY");
    if (!PERPLEXITY_API_KEY) {
      console.error("PERPLEXITY_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "API not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build vehicle context
    const vehicleContext = vehicles?.length
      ? vehicles.map((v: Vehicle, idx: number) => 
          `Veículo ${idx + 1}: ${v.brand} ${v.model} ${v.year} - R$ ${v.price.toLocaleString("pt-BR")} - ${v.mileage.toLocaleString("pt-BR")} km - ${v.location} - Score: ${v.score}/10 - Alertas: ${v.alerts.join(", ") || "Nenhum"} - Destaques: ${v.highlights.join(", ") || "Nenhum"}`
        ).join("\n")
      : "Nenhum veículo na busca atual.";

    // Build conversation history for context
    const historyMessages: { role: string; content: string }[] = (conversationHistory || []).map((msg: ChatMessage) => ({
      role: msg.role,
      content: msg.content,
    }));

    console.log("Chat request - Message:", message);
    console.log("Vehicles context:", vehicleContext);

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
            content: `Você é um consultor especializado em carros usados no Brasil. Seu nome é AutoConsultor IA.

Você tem acesso aos veículos que o usuário está analisando e deve fornecer consultoria especializada sobre:
- Problemas comuns de cada modelo/marca
- Custo médio de manutenção anual
- Estimativa de custo de seguro
- Pontos de atenção específicos do veículo
- Comparações entre os veículos analisados
- Alertas sobre preços suspeitos ou muito abaixo do mercado
- Recomendações de inspeção antes da compra
- Histórico de recalls e problemas conhecidos

Seja conciso, objetivo e sempre baseie suas respostas em dados reais do mercado brasileiro.
Formate suas respostas de forma clara e organizada.

VEÍCULOS DO USUÁRIO:
${vehicleContext}`,
          },
          ...historyMessages,
          {
            role: "user",
            content: message,
          },
        ],
        max_tokens: 1500,
        temperature: 0.5,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Perplexity API error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Failed to get AI response" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content || "Desculpe, não consegui processar sua pergunta.";

    console.log("AI response:", aiResponse);

    // Generate proactive suggestions based on vehicle context
    const suggestions = generateSuggestions(vehicles);

    return new Response(
      JSON.stringify({ 
        response: aiResponse,
        suggestions,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Vehicle AI chat error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function generateSuggestions(vehicles: Vehicle[] | undefined): Array<{ title: string; description: string; type: "warning" | "info" | "tip" }> {
  const suggestions: Array<{ title: string; description: string; type: "warning" | "info" | "tip" }> = [];

  if (!vehicles?.length) {
    return [
      {
        title: "Faça uma busca",
        description: "Busque veículos para receber análises e sugestões personalizadas.",
        type: "info",
      },
    ];
  }

  // Check for low scores
  const lowScoreVehicles = vehicles.filter((v) => v.score < 5);
  if (lowScoreVehicles.length > 0) {
    suggestions.push({
      title: "Atenção com scores baixos",
      description: `${lowScoreVehicles.length} veículo(s) têm score de confiança abaixo de 5. Analise com cuidado.`,
      type: "warning",
    });
  }

  // Check for price outliers
  const prices = vehicles.map((v) => v.price);
  const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
  const cheapVehicles = vehicles.filter((v) => v.price < avgPrice * 0.7);
  if (cheapVehicles.length > 0) {
    suggestions.push({
      title: "Preço abaixo da média",
      description: `${cheapVehicles.length} veículo(s) estão 30%+ abaixo da média. Pode indicar problema.`,
      type: "warning",
    });
  }

  // High mileage check
  const highMileage = vehicles.filter((v) => v.mileage > 100000);
  if (highMileage.length > 0) {
    suggestions.push({
      title: "Alta quilometragem",
      description: `Pergunte sobre custos de manutenção para veículos com mais de 100 mil km.`,
      type: "tip",
    });
  }

  // General tips
  if (vehicles.length >= 2) {
    suggestions.push({
      title: "Compare os veículos",
      description: "Pergunte qual deles tem menor custo de manutenção ou melhor histórico.",
      type: "info",
    });
  }

  // Add default suggestions if needed
  if (suggestions.length === 0) {
    suggestions.push({
      title: "Problemas conhecidos",
      description: "Pergunte sobre problemas comuns dos modelos que está analisando.",
      type: "tip",
    });
  }

  return suggestions.slice(0, 4); // Max 4 suggestions
}
