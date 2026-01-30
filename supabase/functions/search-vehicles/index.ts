import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface VehicleFromPerplexity {
  id: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  mileage: number | null;
  location: string;
  imageUrl: string | null;
  score: number;
  alerts: string[];
  highlights: string[];
  sourceUrl: string | null;
  sourcePlatform: string | null;
}

interface FirecrawlExtractedData {
  imageUrl?: string;
  price?: number;
  mileage?: number;
  location?: string;
  title?: string;
}

// Scrape a single URL using Firecrawl to extract vehicle data
async function scrapeVehicleUrl(url: string, apiKey: string): Promise<FirecrawlExtractedData | null> {
  try {
    console.log("Scraping URL with Firecrawl:", url);
    
    const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: [
          {
            type: "json",
            schema: {
              type: "object",
              properties: {
                imageUrl: {
                  type: "string",
                  description: "URL da imagem principal do veículo (a maior foto do anúncio, geralmente a primeira)",
                },
                price: {
                  type: "number",
                  description: "Preço do veículo em reais (apenas o número, sem R$)",
                },
                mileage: {
                  type: "number",
                  description: "Quilometragem do veículo em km (apenas o número)",
                },
                location: {
                  type: "string",
                  description: "Localização do veículo (cidade e estado)",
                },
                title: {
                  type: "string",
                  description: "Título completo do anúncio",
                },
              },
            },
            prompt: "Extraia as informações do anúncio de veículo: a URL da foto principal (a maior imagem do carro), preço, quilometragem e localização. Para imageUrl, procure a URL da imagem principal do carro no anúncio.",
          },
        ],
        onlyMainContent: true,
        waitFor: 2000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Firecrawl API error:", response.status, errorText);
      return null;
    }

    const data = await response.json();
    console.log("Firecrawl response for", url, ":", JSON.stringify(data));
    
    // Access the extracted JSON data from the response
    const extractedJson = data.data?.json || data.json || null;
    
    if (extractedJson) {
      console.log("Extracted data:", extractedJson);
      return {
        imageUrl: extractedJson.imageUrl || null,
        price: extractedJson.price || null,
        mileage: extractedJson.mileage || null,
        location: extractedJson.location || null,
        title: extractedJson.title || null,
      };
    }
    
    return null;
  } catch (error) {
    console.error("Error scraping URL:", url, error);
    return null;
  }
}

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

    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    const hasFirecrawl = !!FIRECRAWL_API_KEY;
    console.log("Firecrawl available:", hasFirecrawl);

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

MUITO IMPORTANTE - Para cada anúncio você DEVE fornecer:
1. sourceUrl: A URL COMPLETA E REAL do anúncio individual (NÃO páginas de busca/listagem)
   - URLs de anúncio individual têm IDs específicos, como:
     - iCarros: /comprar/cidade-uf/marca/modelo/ano/d12345678
     - OLX: /autos-e-pecas/carros/.../123456789
     - Webmotors: /comprar/marca/modelo/.../id123456
   - NÃO retorne URLs de páginas de busca como /buscar?marca=...
2. sourcePlatform: "OLX", "Webmotors", "iCarros", "Kavak", "Mercado Livre", etc.
3. Dados estimados: preço, quilometragem, localização baseados no que você encontrar

Para cada anúncio, avalie:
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
      "imageUrl": null,
      "score": 7.5,
      "alerts": ["Alerta 1", "Alerta 2"],
      "highlights": ["Destaque 1", "Destaque 2"],
      "sourceUrl": "https://url-COMPLETA-do-anuncio-individual-com-id",
      "sourcePlatform": "OLX"
    }
  ]
}

IMPORTANTE:
- sourceUrl DEVE ser a URL de um anúncio INDIVIDUAL (com ID único), não de uma página de busca
- Encontre até 6 anúncios que correspondam aos critérios
- Priorize anúncios recentes (último mês)
- imageUrl pode ser null, será preenchido posteriormente via scraping`,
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
    let vehicles: VehicleFromPerplexity[] = [];
    try {
      const parsed = JSON.parse(content);
      vehicles = parsed.vehicles || [];
    } catch {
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
      mileage: v.mileage || null,
    }));

    console.log(`Found ${vehicles.length} vehicles from Perplexity`);

    // If Firecrawl is available, enrich vehicles with scraped data
    if (hasFirecrawl && vehicles.length > 0) {
      console.log("Starting Firecrawl enrichment...");
      
      // Limit to first 6 vehicles to avoid timeout and excessive API calls
      const vehiclesToScrape = vehicles.slice(0, 6);
      
      // Filter vehicles with valid sourceUrls
      const vehiclesWithUrls = vehiclesToScrape.filter(v => {
        if (!v.sourceUrl) return false;
        // Check if it looks like a real individual ad URL (has ID pattern)
        const hasIdPattern = /[\/\-]d?\d{6,}/.test(v.sourceUrl) || 
                            /\/\d+\?/.test(v.sourceUrl) ||
                            /id\d+/.test(v.sourceUrl.toLowerCase());
        return hasIdPattern;
      });
      
      console.log(`${vehiclesWithUrls.length} vehicles have valid individual ad URLs`);
      
      // Scrape all valid URLs in parallel
      const scrapePromises = vehiclesWithUrls.map(async (vehicle) => {
        const scrapedData = await scrapeVehicleUrl(vehicle.sourceUrl!, FIRECRAWL_API_KEY!);
        return { vehicleId: vehicle.id, scrapedData };
      });
      
      const scrapeResults = await Promise.all(scrapePromises);
      
      // Create a map of scraped data by vehicle ID
      const scrapedDataMap = new Map<string, FirecrawlExtractedData>();
      for (const result of scrapeResults) {
        if (result.scrapedData) {
          scrapedDataMap.set(result.vehicleId, result.scrapedData);
        }
      }
      
      // Merge scraped data into vehicles
      vehicles = vehicles.map(vehicle => {
        const scraped = scrapedDataMap.get(vehicle.id);
        if (scraped) {
          console.log(`Enriching vehicle ${vehicle.id} with scraped data:`, scraped);
          return {
            ...vehicle,
            imageUrl: scraped.imageUrl || vehicle.imageUrl,
            price: scraped.price || vehicle.price,
            mileage: scraped.mileage || vehicle.mileage,
            location: scraped.location || vehicle.location,
          };
        }
        return vehicle;
      });
      
      console.log("Firecrawl enrichment completed");
    }

    // Add alert for vehicles without mileage
    vehicles = vehicles.map(vehicle => {
      if (!vehicle.mileage || vehicle.mileage === 0) {
        const hasKmAlert = vehicle.alerts.some(a => 
          a.toLowerCase().includes("km") || a.toLowerCase().includes("quilometragem")
        );
        if (!hasKmAlert) {
          vehicle.alerts = [...vehicle.alerts, "Km não informada"];
        }
      }
      return vehicle;
    });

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
