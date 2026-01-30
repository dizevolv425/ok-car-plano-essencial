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
  if (typeof value === "number" && value > 1900 && value < 2100) return value;
  const match = String(value || "").match(/(19|20)\d{2}/);
  return match ? parseInt(match[0], 10) : new Date().getFullYear();
}

// ============= HARD VALIDATION FILTER =============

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

  const blockedDomains = ["example.com", "localhost", "127.0.0.1"];

  const blockedImagePatterns = ["placeholder", "icon", "sprite", "logo", "svg", "data:image", "default", "thumb"];

  const platformDomains: Record<string, string[]> = {
    olx: ["olx.com.br"],
    mercadolivre: ["mercadolivre.com.br", "mlstatic.com"],
    webmotors: ["webmotors.com.br"],
    icarros: ["icarros.com.br"],
    kavak: ["kavak.com"],
    seminovos: ["seminovos.com.br"],
  };

  // ========= URL =========
  if (!url.startsWith("http")) return false;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();

  // Bloqueia domínios fake
  if (blockedDomains.some((d) => host.includes(d))) return false;

  // Garante que domínio bate com a plataforma
  const allowedHosts = platformDomains[listing.platform || ""];
  if (!allowedHosts || !allowedHosts.some((d) => host.includes(d))) {
    return false;
  }

  // Bloqueia páginas genéricas
  if (
    path === "/" ||
    path.includes("search") ||
    path.includes("categoria") ||
    path.includes("estoque") ||
    path.includes("carros")
  ) {
    return false;
  }

  // ========= IMAGEM =========
  if (!image.startsWith("http")) return false;
  if (!/\.(jpg|jpeg|png|webp)$/i.test(image)) return false;
  if (blockedImagePatterns.some((p) => image.toLowerCase().includes(p))) return false;

  try {
    const imgHost = new URL(image).hostname.toLowerCase();
    if (blockedDomains.some((d) => imgHost.includes(d))) return false;
  } catch {
    return false;
  }

  // ========= DADOS =========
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

  if (!detectedBrand) {
    for (const brand of KNOWN_BRANDS) {
      if (cleanTitle.includes(brand.toLowerCase())) {
        detectedBrand = brand;
        break;
      }
    }
  }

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

// ============= SCORING =============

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

    const platformsToScrape = ["icarros", "webmotors", "olx", "mercadolivre", "kavak", "seminovos"];

    const scrapePromises = platformsToScrape.map((platform) =>
      scrapeFromPlatform(platform, FIRECRAWL_API_KEY, brand, model, {
        brand,
        model,
        yearMin,
        yearMax,
        state,
        priceMax,
      })
        .then((result) => ({ platform, ...result }))
        .catch(() => ({
          platform,
          listings: [] as FirecrawlListing[],
          error: "Scrape failed",
        })),
    );

    const results = await Promise.all(scrapePromises);

    let allRawListings: Array<FirecrawlListing & { platform: string }> = [];

    for (const result of results) {
      for (const listing of result.listings) {
        allRawListings.push({ ...listing, platform: result.platform });
      }
    }

    // 🔥 FILTRO FINAL DE QUALIDADE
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
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Erro desconhecido",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
