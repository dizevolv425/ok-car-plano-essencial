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
  price?: number | string;
  mileage?: number | string;
  year?: number | string;
  location?: string;
  imageUrl?: string;
  directUrl?: string;
}

interface SearchFilters {
  brand?: string;
  model?: string;
  yearMin?: number;
  yearMax?: number;
  state?: string;
  priceMax?: number;
}

// ============= PLATFORM URL BUILDERS =============

const platformBuilders: Record<string, (brand: string, model: string, filters: SearchFilters) => string> = {
  icarros: (brand, model, filters) => {
    const terms = [brand, model].filter(Boolean).join("+");
    let url = `https://www.icarros.com.br/comprar/brasil`;
    const params = new URLSearchParams();
    if (terms) params.set("texto", terms);
    if (filters.yearMin) params.set("anoini", filters.yearMin.toString());
    if (filters.yearMax) params.set("anofim", filters.yearMax.toString());
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  },

  webmotors: (brand, model, filters) => {
    const params = new URLSearchParams();
    if (brand) params.set("marca1", brand.toUpperCase());
    if (model) params.set("modelo1", model.toUpperCase());
    if (filters.yearMin) params.set("aession", filters.yearMin.toString());
    const qs = params.toString();
    return `https://www.webmotors.com.br/carros/estoque${qs ? `?${qs}` : ""}`;
  },

  olx: (brand, model) => {
    const terms = [brand, model].filter(Boolean).join("+");
    return `https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios?q=${encodeURIComponent(terms)}`;
  },

  mercadolivre: (brand, model) => {
    const terms = [brand, model].filter(Boolean).join("-");
    if (!terms) return "https://carros.mercadolivre.com.br/";
    return `https://carros.mercadolivre.com.br/${encodeURIComponent(terms)}`;
  },

  kavak: (brand, model) => {
    const terms = [brand, model].filter(Boolean).join("+");
    return `https://www.kavak.com/br/carros-usados${terms ? `?search=${encodeURIComponent(terms)}` : ""}`;
  },

  seminovos: (brand, model) => {
    const terms = [brand, model].filter(Boolean).join("+");
    return `https://www.seminovos.com.br/carro${terms ? `?busca=${encodeURIComponent(terms)}` : ""}`;
  },
};

// ============= NORMALIZATION UTILITIES =============

function normalizePrice(value: unknown): number {
  if (typeof value === "number" && !isNaN(value)) return value;
  if (!value) return 0;
  // Remove R$, dots (thousands separator), spaces, and handle comma as decimal
  const cleaned = String(value)
    .replace(/[R$\s]/gi, "")
    .replace(/\./g, "")
    .replace(",", ".");
  return parseFloat(cleaned) || 0;
}

function normalizeMileage(value: unknown): number | null {
  if (typeof value === "number" && !isNaN(value)) return value;
  if (!value) return null;
  const cleaned = String(value)
    .replace(/[km\s.]/gi, "")
    .replace(",", "");
  const result = parseInt(cleaned, 10);
  return isNaN(result) ? null : result;
}

function normalizeYear(value: unknown): number {
  if (typeof value === "number" && !isNaN(value) && value > 1900 && value < 2100) return value;
  const match = String(value || "").match(/(19|20)\d{2}/);
  return match ? parseInt(match[0], 10) : new Date().getFullYear();
}

// ============= EXTRACTION SCHEMA & PROMPT =============

const extractionSchema = {
  type: "object",
  properties: {
    listings: {
      type: "array",
      description: "Lista de todos os anúncios de veículos visíveis na página",
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "Título do anúncio (marca modelo versão)" },
          price: { type: "number", description: "Preço em reais (apenas número)" },
          mileage: { type: "number", description: "Quilometragem em km (apenas número)" },
          year: { type: "number", description: "Ano do veículo (ex: 2019)" },
          location: { type: "string", description: "Cidade e estado (ex: São Paulo, SP)" },
          imageUrl: { type: "string", description: "URL completa da imagem principal" },
          directUrl: { type: "string", description: "URL completa para o anúncio" },
        },
      },
    },
  },
};

const extractionPrompt = `
Extraia TODOS os anúncios de veículos visíveis nesta página de classificados.
Para cada anúncio, extraia:
- title: título completo do anúncio
- price: preço em reais (apenas número, sem R$ ou pontos)
- mileage: quilometragem (apenas número, sem "km")
- year: ano do veículo (ex: 2019)
- location: cidade e estado (ex: "São Paulo, SP")
- imageUrl: URL COMPLETA (https://...) da imagem principal do veículo
- directUrl: URL COMPLETA (https://...) para acessar o anúncio diretamente

IMPORTANTE:
- Retorne no mínimo 10 anúncios se disponíveis na página
- Para URLs de imagem, pegue a URL original completa
- Ignore banners de publicidade, apenas anúncios de carros reais
`;

// ============= FIRECRAWL SCRAPER =============

async function scrapeFromPlatform(
  platform: string,
  apiKey: string,
  brand: string,
  model: string,
  filters: SearchFilters
): Promise<{ listings: FirecrawlListing[]; error?: string }> {
  const builder = platformBuilders[platform];
  if (!builder) {
    return { listings: [], error: `Unknown platform: ${platform}` };
  }

  const url = builder(brand, model, filters);
  console.log(`[${platform}] Scraping URL: ${url}`);

  try {
    const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        url,
        formats: ["extract"],
        extract: {
          schema: extractionSchema,
          prompt: extractionPrompt,
        },
        waitFor: 3000,
        onlyMainContent: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[${platform}] Firecrawl error ${response.status}:`, errorText.substring(0, 300));
      return { listings: [], error: `HTTP ${response.status}` };
    }

    const data = await response.json();
    console.log(`[${platform}] Firecrawl response keys:`, Object.keys(data));

    // Try multiple paths to find the listings
    const extracted =
      data.data?.extract?.listings ||
      data.data?.extract ||
      data.extract?.listings ||
      data.extract ||
      data.data?.json?.listings ||
      data.json?.listings ||
      [];

    const listings = Array.isArray(extracted) ? extracted : [];
    console.log(`[${platform}] Extracted ${listings.length} listings`);

    return { listings };
  } catch (error) {
    console.error(`[${platform}] Scrape error:`, error);
    return { listings: [], error: error instanceof Error ? error.message : "Unknown error" };
  }
}

// ============= SCORING & ANALYSIS =============

function calculateScore(listing: FirecrawlListing): number {
  let score = 5;
  if (listing.imageUrl) score += 1;
  if (listing.mileage && normalizeMileage(listing.mileage)) score += 0.5;
  if (listing.location) score += 0.5;
  if (listing.directUrl) score += 1;
  const km = normalizeMileage(listing.mileage);
  if (km && km < 50000) score += 1;
  if (km && km < 30000) score += 0.5;
  return Math.min(Math.round(score * 10) / 10, 10);
}

function generateAlerts(listing: FirecrawlListing): string[] {
  const alerts: string[] = [];
  const km = normalizeMileage(listing.mileage);
  if (!km) alerts.push("Km não informada - solicite ao vendedor");
  if (km && km > 150000) alerts.push("Alta quilometragem - verifique histórico");
  if (!listing.imageUrl) alerts.push("Sem foto - solicite imagens ao vendedor");
  return alerts;
}

function generateHighlights(listing: FirecrawlListing): string[] {
  const highlights: string[] = [];
  const km = normalizeMileage(listing.mileage);
  if (km && km < 50000) highlights.push("Baixa quilometragem");
  const year = normalizeYear(listing.year);
  if (year >= new Date().getFullYear() - 3) highlights.push("Veículo recente");
  if (listing.imageUrl) highlights.push("Anúncio com fotos");
  return highlights;
}

function parseTitleForBrandModel(
  title: string,
  defaultBrand?: string,
  defaultModel?: string
): { brand: string; model: string } {
  const words = (title || "").split(/\s+/).filter(Boolean);
  return {
    brand: defaultBrand || words[0] || "Desconhecido",
    model: defaultModel || words[1] || "Desconhecido",
  };
}

// ============= DEDUPLICATION =============

function deduplicateListings(listings: VehicleListing[]): VehicleListing[] {
  const seen = new Set<string>();
  return listings.filter((listing) => {
    const key = `${(listing.brand + listing.model).toLowerCase().replace(/\s/g, "")}-${listing.price}-${listing.year}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ============= MAIN HANDLER =============

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { brand = "", model = "", yearMin, yearMax, state, priceMax } = await req.json();

    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    if (!FIRECRAWL_API_KEY) {
      console.error("FIRECRAWL_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "Firecrawl não configurado. Conecte o Firecrawl nas configurações." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const filters: SearchFilters = { brand, model, yearMin, yearMax, state, priceMax };
    console.log("Search params:", filters);

    // Platforms to scrape in parallel
    const platformsToScrape = ["icarros", "webmotors", "olx", "mercadolivre", "kavak", "seminovos"];

    // Execute all scrapes in parallel
    const scrapePromises = platformsToScrape.map((platform) =>
      scrapeFromPlatform(platform, FIRECRAWL_API_KEY, brand, model, filters)
        .then((result) => ({ platform, ...result }))
        .catch((err) => {
          console.error(`[${platform}] Fatal error:`, err);
          return { platform, listings: [] as FirecrawlListing[], error: err.message };
        })
    );

    const results = await Promise.all(scrapePromises);

    // Collect all listings and errors
    const allErrors: string[] = [];
    let allRawListings: Array<FirecrawlListing & { platform: string }> = [];

    for (const result of results) {
      if (result.error) {
        allErrors.push(`${result.platform}: ${result.error}`);
      }
      for (const listing of result.listings) {
        allRawListings.push({ ...listing, platform: result.platform });
      }
    }

    console.log(`Total raw listings from all platforms: ${allRawListings.length}`);
    console.log(`Errors: ${allErrors.length > 0 ? allErrors.join(", ") : "none"}`);

    // If ALL platforms failed with errors and no listings, return service unavailable
    if (allRawListings.length === 0 && allErrors.length === platformsToScrape.length) {
      return new Response(
        JSON.stringify({
          error: "Falha ao conectar com os sites de anúncios. Tente novamente em alguns minutos.",
          details: allErrors,
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Transform to VehicleListing format
    const vehicles: VehicleListing[] = allRawListings.map((listing, idx) => {
      const { brand: parsedBrand, model: parsedModel } = parseTitleForBrandModel(
        listing.title || "",
        brand,
        model
      );
      const platformName = listing.platform.charAt(0).toUpperCase() + listing.platform.slice(1);

      return {
        id: `${listing.platform}-${Date.now()}-${idx}`,
        brand: parsedBrand,
        model: parsedModel,
        year: normalizeYear(listing.year),
        price: normalizePrice(listing.price),
        mileage: normalizeMileage(listing.mileage),
        location: listing.location || (state ? `${state}, Brasil` : "Brasil"),
        imageUrl: listing.imageUrl || null,
        score: calculateScore(listing),
        alerts: generateAlerts(listing),
        highlights: generateHighlights(listing),
        sourceUrl: listing.directUrl || null,
        sourcePlatform: platformName,
      };
    });

    // Filter by price if specified
    let filteredVehicles = vehicles;
    if (priceMax && priceMax > 0) {
      filteredVehicles = vehicles.filter((v) => v.price === 0 || v.price <= priceMax);
    }

    // Deduplicate
    const uniqueVehicles = deduplicateListings(filteredVehicles);

    // Sort by score descending
    uniqueVehicles.sort((a, b) => b.score - a.score);

    console.log(`Returning ${uniqueVehicles.length} unique vehicles`);

    return new Response(
      JSON.stringify({ vehicles: uniqueVehicles }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Search vehicles error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
