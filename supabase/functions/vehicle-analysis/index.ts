import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface VehicleData {
  id: string;
  title?: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  mileage: number | null;
  location: string;
  score: number;
  alerts: string[];
  highlights: string[];
  sourceUrl?: string | null;
  sourcePlatform?: string | null;
}

interface AnalysisResponse {
  riskAnalysis: string;
  commonProblems: string;
  maintenanceCost: string;
  insuranceEstimate: string;
  inspectionChecklist: Array<{ category: string; items: string[] }>;
}

async function callPerplexity(prompt: string, apiKey: string): Promise<string> {
  const response = await fetch("https://api.perplexity.ai/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "sonar",
      messages: [
        {
          role: "system",
          content: `Você é um especialista em veículos usados no Brasil. Forneça informações precisas, atuais e relevantes para o mercado brasileiro. Responda sempre em português brasileiro. Use markdown para formatação.`,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: 1500,
      temperature: 0.3,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Perplexity API error:", response.status, errorText);
    throw new Error(`Perplexity API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || "";
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(price);
}

function formatMileage(km: number | null): string {
  if (km === null || km === 0) return "não informada";
  return new Intl.NumberFormat("pt-BR").format(km) + " km";
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const PERPLEXITY_API_KEY = Deno.env.get("PERPLEXITY_API_KEY");
    if (!PERPLEXITY_API_KEY) {
      throw new Error("PERPLEXITY_API_KEY não configurada");
    }

    const { vehicle } = (await req.json()) as { vehicle: VehicleData };

    if (!vehicle || !vehicle.brand || !vehicle.model) {
      return new Response(
        JSON.stringify({ error: "Dados do veículo incompletos" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const vehicleDescription = `${vehicle.brand} ${vehicle.model} ${vehicle.year}, preço ${formatPrice(vehicle.price)}, quilometragem ${formatMileage(vehicle.mileage)}, localizado em ${vehicle.location || "Brasil"}`;

    console.log(`Analyzing vehicle: ${vehicleDescription}`);

    // Execute all Perplexity calls in parallel for faster response
    const [riskAnalysis, commonProblems, maintenanceCost, insuranceEstimate] = await Promise.all([
      // 1. Risk Analysis
      callPerplexity(
        `Analise os riscos de comprar este veículo usado: ${vehicleDescription}.

Considere:
- O preço está dentro da média de mercado para este modelo/ano?
- A quilometragem é compatível com a idade do veículo?
- Quais são os sinais de alerta para fraudes neste modelo?
- O que verificar na documentação?

Forneça uma análise objetiva e prática em formato markdown com seções claras. Máximo 400 palavras.`,
        PERPLEXITY_API_KEY
      ),

      // 2. Common Problems
      callPerplexity(
        `Quais são os problemas mais comuns do ${vehicle.brand} ${vehicle.model} (anos próximos a ${vehicle.year}) no Brasil?

Inclua:
- Recalls conhecidos
- Defeitos frequentes reportados por proprietários
- Peças que costumam falhar ou desgastar rapidamente
- Problemas específicos do motor/transmissão

Forneça informações específicas e verificáveis em formato markdown. Máximo 400 palavras.`,
        PERPLEXITY_API_KEY
      ),

      // 3. Maintenance Cost
      callPerplexity(
        `Qual é o custo estimado de manutenção anual de um ${vehicle.brand} ${vehicle.model} ${vehicle.year} no Brasil?

Inclua:
- Custo médio de revisões programadas
- Preço médio de peças de desgaste (pastilhas, filtros, óleo, pneus)
- Comparação com concorrentes diretos (é mais caro ou barato de manter?)
- Disponibilidade de peças no mercado

Forneça valores aproximados em reais (R$) quando possível. Formato markdown. Máximo 350 palavras.`,
        PERPLEXITY_API_KEY
      ),

      // 4. Insurance Estimate
      callPerplexity(
        `Qual é a estimativa de seguro para um ${vehicle.brand} ${vehicle.model} ${vehicle.year} no Brasil, valor de mercado ${formatPrice(vehicle.price)}?

Inclua:
- Faixa de preço do seguro anual (valor mínimo e máximo estimados)
- Fatores que mais influenciam o preço do seguro deste modelo
- Dicas para economizar no seguro
- Índice de roubo/furto deste modelo

Forneça valores aproximados em reais (R$). Formato markdown. Máximo 300 palavras.`,
        PERPLEXITY_API_KEY
      ),
    ]);

    // Generate inspection checklist (static but customized)
    const inspectionChecklist = [
      {
        category: "Motor e Mecânica",
        items: [
          "Verificar vazamentos de óleo e fluidos",
          "Checar nível e cor do óleo do motor",
          "Ouvir ruídos anormais com motor ligado",
          "Verificar funcionamento do ar-condicionado",
          "Testar todos os modos de transmissão",
          "Verificar funcionamento dos freios",
        ],
      },
      {
        category: "Carroceria e Pintura",
        items: [
          "Procurar sinais de repintura ou massa",
          "Verificar alinhamento de portas e capô",
          "Checar ferrugem nas caixas de roda e assoalho",
          "Verificar folgas e desalinhamentos",
          "Conferir vidros originais (etiquetas)",
        ],
      },
      {
        category: "Interior e Elétrica",
        items: [
          "Testar todos os vidros elétricos",
          "Verificar funcionamento do painel",
          "Testar luzes internas e externas",
          "Checar funcionamento dos comandos do volante",
          "Verificar estado dos bancos e acabamentos",
          "Testar sistema de som e conectividade",
        ],
      },
      {
        category: "Pneus e Rodas",
        items: [
          "Verificar desgaste dos pneus (mínimo 3mm)",
          "Checar se os 4 pneus são da mesma marca/modelo",
          "Verificar condição das rodas (amassados, riscos)",
          "Conferir estepe e macaco",
        ],
      },
      {
        category: "Documentação",
        items: [
          "Verificar se CRLV está em dia",
          "Consultar débitos de IPVA e multas",
          "Verificar número do chassi e motor",
          "Conferir se há restrições no veículo",
          "Solicitar histórico de manutenção",
        ],
      },
    ];

    const analysisResult: AnalysisResponse = {
      riskAnalysis,
      commonProblems,
      maintenanceCost,
      insuranceEstimate,
      inspectionChecklist,
    };

    console.log("Analysis completed successfully");

    return new Response(JSON.stringify(analysisResult), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Vehicle analysis error:", error);
    const errorMessage = error instanceof Error ? error.message : "Erro desconhecido";
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
