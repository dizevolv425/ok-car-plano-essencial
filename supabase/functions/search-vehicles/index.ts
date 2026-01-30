import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ================= BRAND DATABASE =================

const KNOWN_BRANDS = [
  "Honda",
  "Toyota",
  "Volkswagen",
  "BMW",
  "Mercedes",
  "Chevrolet",
  "Fiat",
  "Hyundai",
  "Renault",
  "Nissan",
  "Jeep",
  "Ford",
  "Audi",
  "Peugeot",
  "Citroën",
  "Mitsubishi",
  "Kia",
  "Volvo",
  "Mazda",
  "Subaru",
];

// ================= INTERFACES =================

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

// ============= VALIDATION FILTER =============

function isValidVehicleListing(listing: FirecrawlListing & { platform?: string }): boolean {
  const title = (listing.title || "").toLowerCase();
  const url = listing.directUrl || "";
  const image = listing.imageUrl || "";

  const blockedWords = [
    "peça",
    "pecas",
    "acessório",
    "categoria",
    "consórcio",
    "financiamento",
    "roda",
    "pneu",
    "farol",
    "sucata",
    "manual",
    "kit",
    "capa",
    "moto",
  ];

  const blockedImagePatterns = ["placeholder", "icon", "sprite", "logo", "svg", "data:image", "default", "thumb"];

  const blockedDomains = ["example.com", "localhost", "127.0.0.1"];

  const platformDomains: Record<string, string[]> = {
    olx: ["olx.com.br"],
    mercadolivre: ["mercadolivre.com.br", "mlstatic.com"],
    webmotors: ["webmotors.com.br"],
    icarros: ["icarros.com.br"],
    kavak: ["kavak.com"],
    seminovos: ["seminovos.com.br"],
  };

  // ========== URL HARD VALIDATION ==========
  if (!url.startsWith("http")) return false;

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    // Bloqueia domínios fake
    if (blockedDomains.some((d) => host.includes(d))) return false;

    // Garante que o link bate com a plataforma de origem
    const allowedHosts = platformDomains[listing.platform || ""];
    if (allowedHosts && !allowedHosts.some((d) => host.includes(d))) {
      return false;
    }

    // Bloqueia páginas de busca/categoria
    const path = parsed.pathname.toLowerCase();
    if (path.includes("search") || path.includes("categoria") || path.includes("carros") || path.includes("estoque")) {
      return false;
    }
  } catch {
    return false;
  }

  // ========== IMAGEM ==========
  if (!image.startsWith("http")) return false;

  // Bloqueia imagens falsas / ícones
  if (blockedImagePatterns.some((p) => image.toLowerCase().includes(p))) {
    return false;
  }

  // Aceita:
  // - URLs com extensão (jpg/png/webp)
  // - URLs de CDN sem extensão (mlstatic, olx, kavak, etc)
  const isLikelyRealImage =
    /\.(jpg|jpeg|png|webp)$/i.test(image) ||
    image.includes("mlstatic") ||
    image.includes("olx") ||
    image.includes("kavak") ||
    image.includes("webmotors") ||
    image.includes("icarros");

  if (!isLikelyRealImage) return false;

  // ========== DADOS ==========
  if (!listing.price || normalizePrice(listing.price) <= 0) return false;
  if (!listing.year || normalizeYear(listing.year) < 1950) return false;

  for (const word of blockedWords) {
    if (title.includes(word)) return false;
  }

  return true;
}

// ============= SMART BRAND / MODEL PARSER =============

function parseTitleForBrandModel(
  title: string,
  defaultBrand?: string,
  defaultModel?: string,
): { brand: string; model: string } {
  const cleanTitle = (title || "").toLowerCase();

  let detectedBrand = defaultBrand || "";
  let detectedModel = defaultModel || "";

  // Detect brand
  if (!detectedBrand) {
    for (const brand of KNOWN_BRANDS) {
      if (cleanTitle.includes(brand.toLowerCase())) {
        detectedBrand = brand;
        break;
      }
    }
  }

  // Detect model
  if (!detectedModel && detectedBrand) {
    const words = cleanTitle.split(/\s+/);
    const brandIndex = words.findIndex((w) => w === detectedBrand.toLowerCase());

    if (brandIndex >= 0 && words[brandIndex + 1]) {
      detectedModel = words[brandIndex + 1];
    }
  }

  return {
    brand: detectedBrand || "Desconhecido",
    model: detectedModel
      ? detectedModel.charAt(0).toUpperCase() + detectedModel.slice(1).toLowerCase()
      : "Desconhecido",
  };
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

// ============= SCRAPE FROM PLATFORM =============

const extractionSchema = {
  type: "object",
  properties: {
    listings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string", description: "Título do anúncio (marca modelo ano)" },
          price: { type: "number", description: "Preço em reais (só número, sem R$ ou pontos)" },
          mileage: { type: "number", description: "Quilometragem em km (só número, sem 'km')" },
          year: { type: "number", description: "Ano do veículo (ex: 2019)" },
          location: { type: "string", description: "Cidade e estado (ex: São Paulo, SP)" },
          imageUrl: { type: "string", description: "URL completa da imagem principal do veículo" },
          directUrl: { type: "string", description: "URL completa para acessar o anúncio diretamente" },
        },
      },
    },
  },
};

const extractionPrompt = `
Extraia TODOS os anúncios de veículos (carros) visíveis nesta página.
Para cada anúncio, extraia:
- title: título completo do anúncio
- price: preço em reais (apenas número, sem R$ ou pontos)
- mileage: quilometragem (apenas número, sem "km")
- year: ano do veículo (ex: 2019)
- location: cidade e estado (ex: "São Paulo, SP")
- imageUrl: URL completa da imagem principal do veículo
- directUrl: URL completa para acessar o anúncio diretamente

Retorne no mínimo 10 anúncios se disponíveis. Ignore peças, acessórios, motos.
`;

interface ScrapeResult {
  listings: FirecrawlListing[];
  error?: string;
}

async function scrapeFromPlatform(
  platform: string,
  apiKey: string,
  brand: string,
  model: string,
  filters: SearchFilters,
): Promise<ScrapeResult> {
  const builder = platformBuilders[platform];
  if (!builder) {
    console.log(`No builder for platform: ${platform}`);
    return { listings: [], error: "No builder" };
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
        waitFor: 8000,
        onlyMainContent: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[${platform}] Firecrawl error ${response.status}: ${errorText}`);
      return { listings: [], error: `HTTP ${response.status}` };
    }

    const data = await response.json();

    // Try to find listings in various response structures
    const extract = data?.data?.extract || data?.extract || {};
    const listings: FirecrawlListing[] = extract?.listings || [];

    console.log(`[${platform}] Found ${listings.length} listings`);
    return { listings };
  } catch (err) {
    console.error(`[${platform}] Scrape error:`, err);
    return { listings: [], error: err instanceof Error ? err.message : "Unknown error" };
  }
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
      return new Response(JSON.stringify({ error: "Firecrawl não configurado." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const filters: SearchFilters = { brand, model, yearMin, yearMax, state, priceMax };

    const platformsToScrape = ["icarros", "webmotors", "olx", "mercadolivre", "kavak", "seminovos"];

    const scrapePromises = platformsToScrape.map((platform) =>
      scrapeFromPlatform(platform, FIRECRAWL_API_KEY, brand, model, filters)
        .then((result) => ({ platform, ...result }))
        .catch(() => ({ platform, listings: [] as FirecrawlListing[], error: "Scrape failed" })),
    );

    const results = await Promise.all(scrapePromises);

    let allRawListings: Array<FirecrawlListing & { platform: string }> = [];

    for (const result of results) {
      for (const listing of result.listings) {
        allRawListings.push({
          ...listing,
          platform: result.platform.toLowerCase(), // 🔥 NORMALIZA A PLATAFORMA
        });
      }
    }

    // ✅ FILTER INVALID LISTINGS HERE
    const vehicles: VehicleListing[] = allRawListings.filter(isValidVehicleListing).map((listing, idx) => {
      const { brand: parsedBrand, model: parsedModel } = parseTitleForBrandModel(listing.title || "", brand, model);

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

    let filteredVehicles = vehicles;
    if (priceMax && priceMax > 0) {
      filteredVehicles = vehicles.filter((v) => v.price === 0 || v.price <= priceMax);
    }

    const uniqueVehicles = deduplicateListings(filteredVehicles);
    uniqueVehicles.sort((a, b) => b.score - a.score);

    return new Response(JSON.stringify({ vehicles: uniqueVehicles }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Erro desconhecido" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
