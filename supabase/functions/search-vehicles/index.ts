import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface VehicleListing {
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
  sourcePlatform: string;
}

interface FirecrawlListing {
  title?: string;
  price?: number;
  mileage?: number;
  year?: number;
  location?: string;
  imageUrl?: string;
  directUrl?: string;
}

// Build iCarros search URL based on filters
function buildICarrosUrl(brand?: string, model?: string, yearMin?: number, yearMax?: number, state?: string): string {
  let url = "https://www.icarros.com.br/comprar";
  
  // Add state or use "brasil" for national search
  if (state) {
    // Convert state code to lowercase
    url += `/${state.toLowerCase()}`;
  } else {
    url += "/brasil";
  }
  
  // Add brand and model
  if (brand) {
    url += `/${brand.toLowerCase().replace(/\s+/g, "-")}`;
    if (model) {
      url += `/${model.toLowerCase().replace(/\s+/g, "-")}`;
    }
  }
  
  // Add year filters as query params
  const params = new URLSearchParams();
  if (yearMin) params.set("anoini", yearMin.toString());
  if (yearMax) params.set("anofim", yearMax.toString());
  
  const queryString = params.toString();
  if (queryString) {
    url += `?${queryString}`;
  }
  
  return url;
}

// Build Webmotors search URL
function buildWebmotorsUrl(brand?: string, model?: string): string {
  let url = "https://www.webmotors.com.br/carros/estoque";
  
  const params = new URLSearchParams();
  if (brand) params.set("marca1", brand.toUpperCase());
  if (model) params.set("modelo1", model.toUpperCase());
  
  const queryString = params.toString();
  if (queryString) {
    url += `?${queryString}`;
  }
  
  return url;
}

// Scrape listing page using Firecrawl
async function scrapeListingPage(url: string, apiKey: string, platform: string): Promise<FirecrawlListing[]> {
  try {
    console.log(`Scraping ${platform} listing page:`, url);
    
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
                listings: {
                  type: "array",
                  description: "Lista de todos os anúncios de carros visíveis na página",
                  items: {
                    type: "object",
                    properties: {
                      title: {
                        type: "string",
                        description: "Título do anúncio (marca, modelo, versão do carro)",
                      },
                      price: {
                        type: "number",
                        description: "Preço do veículo em reais (apenas número, sem R$ ou pontos)",
                      },
                      mileage: {
                        type: "number",
                        description: "Quilometragem em km (apenas número)",
                      },
                      year: {
                        type: "number",
                        description: "Ano do veículo (ex: 2019, 2020)",
                      },
                      location: {
                        type: "string",
                        description: "Cidade e estado do anúncio",
                      },
                      imageUrl: {
                        type: "string",
                        description: "URL completa da imagem principal do carro",
                      },
                      directUrl: {
                        type: "string",
                        description: "URL completa do link para o anúncio individual",
                      },
                    },
                  },
                },
              },
            },
            prompt: `Esta é uma página de listagem de carros usados do ${platform}. 
Extraia TODOS os anúncios de carros visíveis na página.
Para cada anúncio, capture:
- title: o título/descrição do carro (marca modelo versão)
- price: o preço (apenas números, sem R$ ou formatação)
- mileage: quilometragem (apenas números)
- year: ano do veículo
- location: cidade/estado
- imageUrl: a URL COMPLETA da imagem do carro (https://...)
- directUrl: a URL COMPLETA do link para a página individual do anúncio

IMPORTANTE: Para URLs de imagem, pegue a URL original completa (não base64 ou data URLs).
Retorne até 10 anúncios.`,
          },
        ],
        onlyMainContent: true,
        waitFor: 3000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Firecrawl API error for ${platform}:`, response.status, errorText);
      return [];
    }

    const data = await response.json();
    console.log(`Firecrawl response for ${platform}:`, JSON.stringify(data).substring(0, 500));
    
    // Access the extracted JSON data from the response
    const extractedJson = data.data?.json || data.json || null;
    
    if (extractedJson && Array.isArray(extractedJson.listings)) {
      console.log(`Extracted ${extractedJson.listings.length} listings from ${platform}`);
      return extractedJson.listings;
    }
    
    console.log(`No listings found in response from ${platform}`);
    return [];
  } catch (error) {
    console.error(`Error scraping ${platform}:`, error);
    return [];
  }
}

// Parse brand and model from title
function parseTitleForBrandModel(title: string, defaultBrand?: string, defaultModel?: string): { brand: string; model: string } {
  const words = title.split(/\s+/);
  return {
    brand: defaultBrand || words[0] || "Desconhecido",
    model: defaultModel || words[1] || "Desconhecido",
  };
}

// Generate a simple score based on available data
function calculateScore(listing: FirecrawlListing): number {
  let score = 5; // Base score
  
  // Has image: +1
  if (listing.imageUrl) score += 1;
  
  // Has mileage info: +0.5
  if (listing.mileage && listing.mileage > 0) score += 0.5;
  
  // Has location: +0.5
  if (listing.location) score += 0.5;
  
  // Has direct URL: +1
  if (listing.directUrl) score += 1;
  
  // Low mileage bonus (under 50k km): +1
  if (listing.mileage && listing.mileage < 50000) score += 1;
  
  return Math.min(score, 10);
}

// Generate alerts based on listing data
function generateAlerts(listing: FirecrawlListing): string[] {
  const alerts: string[] = [];
  
  if (!listing.mileage || listing.mileage === 0) {
    alerts.push("Km não informada - solicite ao vendedor");
  }
  
  if (listing.mileage && listing.mileage > 150000) {
    alerts.push("Alta quilometragem - verifique histórico de manutenção");
  }
  
  if (!listing.imageUrl) {
    alerts.push("Sem foto - solicite mais imagens ao vendedor");
  }
  
  return alerts;
}

// Generate highlights based on listing data
function generateHighlights(listing: FirecrawlListing): string[] {
  const highlights: string[] = [];
  
  if (listing.mileage && listing.mileage < 50000) {
    highlights.push("Baixa quilometragem");
  }
  
  if (listing.year && listing.year >= new Date().getFullYear() - 3) {
    highlights.push("Veículo recente");
  }
  
  if (listing.imageUrl) {
    highlights.push("Anúncio com fotos");
  }
  
  return highlights;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { brand, model, yearMin, yearMax, state, priceMax } = await req.json();

    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    if (!FIRECRAWL_API_KEY) {
      console.error("FIRECRAWL_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "Firecrawl not configured. Please connect Firecrawl in settings." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Search params:", { brand, model, yearMin, yearMax, state, priceMax });

    // Build URLs for classified platforms
    const icarrosUrl = buildICarrosUrl(brand, model, yearMin, yearMax, state);
    console.log("iCarros URL:", icarrosUrl);

    // Scrape iCarros listing page
    const listings = await scrapeListingPage(icarrosUrl, FIRECRAWL_API_KEY, "iCarros");
    
    console.log(`Found ${listings.length} raw listings from iCarros`);

    // If no results from iCarros, try Webmotors
    let allListings = listings;
    if (listings.length === 0 && brand) {
      console.log("No results from iCarros, trying Webmotors...");
      const webmotorsUrl = buildWebmotorsUrl(brand, model);
      console.log("Webmotors URL:", webmotorsUrl);
      const webmotorsListings = await scrapeListingPage(webmotorsUrl, FIRECRAWL_API_KEY, "Webmotors");
      allListings = webmotorsListings.map(l => ({ ...l, platform: "Webmotors" })) as any;
    }

    // Transform listings to vehicle format
    const vehicles: VehicleListing[] = allListings.slice(0, 10).map((listing, idx) => {
      const { brand: parsedBrand, model: parsedModel } = parseTitleForBrandModel(
        listing.title || "",
        brand,
        model
      );
      
      // Determine platform from the listing or default
      const platform = (listing as any).platform || "iCarros";
      
      return {
        id: `${platform.toLowerCase()}-${Date.now()}-${idx}`,
        brand: parsedBrand,
        model: parsedModel,
        year: listing.year || yearMin || new Date().getFullYear(),
        price: listing.price || 0,
        mileage: listing.mileage || null,
        location: listing.location || (state ? `${state}, Brasil` : "Brasil"),
        imageUrl: listing.imageUrl || null,
        score: calculateScore(listing),
        alerts: generateAlerts(listing),
        highlights: generateHighlights(listing),
        sourceUrl: listing.directUrl || null,
        sourcePlatform: platform,
      };
    });

    // Filter by price if specified
    let filteredVehicles = vehicles;
    if (priceMax) {
      filteredVehicles = vehicles.filter(v => v.price === 0 || v.price <= priceMax);
    }

    console.log(`Returning ${filteredVehicles.length} vehicles`);

    return new Response(
      JSON.stringify({ vehicles: filteredVehicles }),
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
