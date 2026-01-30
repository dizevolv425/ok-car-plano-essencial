/// <reference types="https://esm.sh/@supabase/functions-js/src/edge-runtime.d.ts" />

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface VehicleListing {
  id: string;
  title: string;
  price: number;
  mileage: number;
  year: number;
  location: string;
  source: string;
  imageUrl: string;
  directUrl: string;
  trustScore: number;
  analysis: {
    priceAnalysis: string;
    riskFactors: string[];
    positiveFactors: string[];
    recommendation: string;
  };
}

interface ScrapeResult {
  listings: Array<{
    title: string;
    price: string | number;
    mileage: string | number;
    year: string | number;
    location: string;
    imageUrl: string;
    directUrl: string;
  }>;
  error?: string;
}

const PLATFORMS = [
  { name: 'icarros', displayName: 'iCarros' },
  { name: 'webmotors', displayName: 'Webmotors' },
  { name: 'olx', displayName: 'OLX' },
  { name: 'mercadolivre', displayName: 'Mercado Livre' },
  { name: 'kavak', displayName: 'Kavak' },
  { name: 'seminovos', displayName: 'Seminovos' },
];

function buildPlatformUrl(platform: string, brand: string, model: string): string {
  const query = encodeURIComponent(`${brand} ${model}`.trim());
  
  switch (platform) {
    case 'icarros':
      return `https://www.icarros.com.br/comprar/brasil/${brand.toLowerCase()}/${model.toLowerCase()}`;
    case 'webmotors':
      return `https://www.webmotors.com.br/carros/estoque?tipoveiculo=carros&marca1=${brand}&modelo1=${model}`;
    case 'olx':
      return `https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios?q=${query}`;
    case 'mercadolivre':
      return `https://carros.mercadolivre.com.br/${brand.toLowerCase()}/${model.toLowerCase()}`;
    case 'kavak':
      return `https://www.kavak.com/br/carros-seminovos/${brand.toLowerCase()}-${model.toLowerCase()}`;
    case 'seminovos':
      return `https://www.seminovos.com.br/carro/${brand.toLowerCase()}/${model.toLowerCase()}`;
    default:
      return `https://www.google.com/search?q=${query}+carro+venda`;
  }
}

async function scrapeFromPlatform(
  platform: string,
  apiKey: string,
  brand: string,
  model: string,
  filters: { yearMin?: number; yearMax?: number; priceMin?: number; priceMax?: number }
): Promise<ScrapeResult> {
  try {
    const url = buildPlatformUrl(platform, brand, model);
    
    const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        url,
        formats: ['extract'],
        extract: {
          schema: {
            type: 'object',
            properties: {
              listings: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    price: { type: 'string' },
                    mileage: { type: 'string' },
                    year: { type: 'string' },
                    location: { type: 'string' },
                    imageUrl: { type: 'string' },
                    directUrl: { type: 'string' },
                  },
                },
              },
            },
          },
          prompt: `Extract all vehicle listings from this page. For each listing, extract: title (vehicle name/description), price (as number or string with currency), mileage/km, year, location/city, image URL, and direct link to the listing. Focus on ${brand} ${model} vehicles.`,
        },
        timeout: 30000,
      }),
    });

    if (!response.ok) {
      console.error(`Firecrawl error for ${platform}: ${response.status}`);
      return { listings: [], error: `HTTP ${response.status}` };
    }

    const data = await response.json();
    const listings = data?.data?.extract?.listings || [];
    
    return { listings };
  } catch (error) {
    console.error(`Error scraping ${platform}:`, error);
    return { listings: [], error: String(error) };
  }
}

function parsePrice(priceStr: string | number): number {
  if (typeof priceStr === 'number') return priceStr;
  const cleaned = priceStr.replace(/[^\d]/g, '');
  return parseInt(cleaned, 10) || 0;
}

function parseMileage(mileageStr: string | number): number {
  if (typeof mileageStr === 'number') return mileageStr;
  const cleaned = mileageStr.replace(/[^\d]/g, '');
  return parseInt(cleaned, 10) || 0;
}

function parseYear(yearStr: string | number): number {
  if (typeof yearStr === 'number') return yearStr;
  const match = yearStr.match(/\d{4}/);
  return match ? parseInt(match[0], 10) : new Date().getFullYear();
}

function isValidVehicleListing(
  listing: { title?: string; price?: string | number; year?: string | number },
  brand: string,
  model: string
): boolean {
  if (!listing.title) return false;
  
  const title = listing.title.toLowerCase();
  const brandLower = brand.toLowerCase();
  const modelLower = model.toLowerCase();
  
  // Check if title contains brand or model
  const hasRelevantContent = title.includes(brandLower) || title.includes(modelLower);
  if (!hasRelevantContent) return false;
  
  // Check for valid price
  const price = parsePrice(listing.price || '0');
  if (price < 5000 || price > 2000000) return false;
  
  // Check for valid year
  const year = parseYear(listing.year || '0');
  const currentYear = new Date().getFullYear();
  if (year < 1990 || year > currentYear + 1) return false;
  
  return true;
}

function generateTrustScore(listing: VehicleListing, averagePrice: number): number {
  let score = 7.0;
  
  // Price analysis
  const priceRatio = listing.price / averagePrice;
  if (priceRatio < 0.7) score -= 1.5; // Too cheap, suspicious
  else if (priceRatio < 0.85) score -= 0.5;
  else if (priceRatio > 1.3) score -= 1.0; // Overpriced
  else if (priceRatio >= 0.9 && priceRatio <= 1.1) score += 1.0; // Fair price
  
  // Mileage analysis
  const expectedKmPerYear = 12000;
  const vehicleAge = new Date().getFullYear() - listing.year;
  const expectedMileage = vehicleAge * expectedKmPerYear;
  const mileageRatio = listing.mileage / expectedMileage;
  
  if (mileageRatio < 0.5) score += 0.5; // Low mileage
  else if (mileageRatio > 1.5) score -= 0.5; // High mileage
  
  // Has image
  if (listing.imageUrl && listing.imageUrl.startsWith('http')) score += 0.3;
  
  // Has location
  if (listing.location && listing.location.length > 2) score += 0.2;
  
  return Math.max(1, Math.min(10, Math.round(score * 10) / 10));
}

function generateAnalysis(
  listing: VehicleListing,
  averagePrice: number
): VehicleListing['analysis'] {
  const priceRatio = listing.price / averagePrice;
  const riskFactors: string[] = [];
  const positiveFactors: string[] = [];
  
  // Price analysis
  let priceAnalysis = '';
  if (priceRatio < 0.7) {
    priceAnalysis = 'Preço muito abaixo do mercado - investigar motivo';
    riskFactors.push('Preço suspeito');
  } else if (priceRatio < 0.85) {
    priceAnalysis = 'Preço abaixo da média - possível oportunidade';
    positiveFactors.push('Bom preço');
  } else if (priceRatio > 1.3) {
    priceAnalysis = 'Preço acima do mercado';
    riskFactors.push('Preço elevado');
  } else {
    priceAnalysis = 'Preço dentro da média do mercado';
    positiveFactors.push('Preço justo');
  }
  
  // Mileage analysis
  const expectedKmPerYear = 12000;
  const vehicleAge = new Date().getFullYear() - listing.year;
  const expectedMileage = vehicleAge * expectedKmPerYear;
  const mileageRatio = listing.mileage / expectedMileage;
  
  if (mileageRatio < 0.7) {
    positiveFactors.push('Baixa quilometragem');
  } else if (mileageRatio > 1.5) {
    riskFactors.push('Alta quilometragem');
  }
  
  // Year analysis
  if (vehicleAge <= 3) {
    positiveFactors.push('Veículo recente');
  } else if (vehicleAge > 10) {
    riskFactors.push('Veículo com mais de 10 anos');
  }
  
  // Generate recommendation
  let recommendation = '';
  if (riskFactors.length === 0 && positiveFactors.length >= 2) {
    recommendation = 'Boa opção de compra. Verifique documentação e faça vistoria.';
  } else if (riskFactors.length >= 2) {
    recommendation = 'Proceda com cautela. Recomendamos vistoria detalhada.';
  } else {
    recommendation = 'Anúncio padrão. Verifique histórico do veículo.';
  }
  
  return {
    priceAnalysis,
    riskFactors,
    positiveFactors,
    recommendation,
  };
}

function deduplicateListings(listings: VehicleListing[]): VehicleListing[] {
  const seen = new Map<string, VehicleListing>();
  
  for (const listing of listings) {
    const key = `${listing.title.toLowerCase().slice(0, 30)}-${listing.price}-${listing.year}`;
    if (!seen.has(key) || listing.trustScore > (seen.get(key)?.trustScore || 0)) {
      seen.set(key, listing);
    }
  }
  
  return Array.from(seen.values());
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { brand, model, yearMin, yearMax, priceMin, priceMax } = await req.json();

    if (!model) {
      return new Response(
        JSON.stringify({ error: "Model is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    if (!FIRECRAWL_API_KEY) {
      return new Response(
        JSON.stringify({ error: "Firecrawl API key not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const searchBrand = brand || '';
    const filters = { yearMin, yearMax, priceMin, priceMax };

    console.log(`Searching for: ${searchBrand} ${model}`);

    // Scrape from all platforms in parallel
    const scrapePromises = PLATFORMS.map((platform) =>
      scrapeFromPlatform(platform.name, FIRECRAWL_API_KEY, searchBrand, model, filters)
        .then((result: ScrapeResult) => ({ platform: platform.name, displayName: platform.displayName, ...result }))
    );

    const results = await Promise.all(scrapePromises);

    // Process and normalize results
    const allListings: VehicleListing[] = [];
    let listingId = 0;

    for (const result of results) {
      if (result.error) {
        console.log(`${result.displayName}: Error - ${result.error}`);
        continue;
      }

      for (const rawListing of result.listings) {
        if (!isValidVehicleListing(rawListing, searchBrand, model)) continue;

        const listing: VehicleListing = {
          id: `${result.platform}-${++listingId}`,
          title: rawListing.title || `${searchBrand} ${model}`,
          price: parsePrice(rawListing.price),
          mileage: parseMileage(rawListing.mileage),
          year: parseYear(rawListing.year),
          location: rawListing.location || 'Brasil',
          source: result.displayName,
          imageUrl: rawListing.imageUrl || '/placeholder.svg',
          directUrl: rawListing.directUrl || '#',
          trustScore: 0,
          analysis: {
            priceAnalysis: '',
            riskFactors: [],
            positiveFactors: [],
            recommendation: '',
          },
        };

        allListings.push(listing);
      }

      console.log(`${result.displayName}: ${result.listings.length} listings found`);
    }

    // Calculate average price for trust score
    const validPrices = allListings.map((l) => l.price).filter((p) => p > 0);
    const averagePrice = validPrices.length > 0
      ? validPrices.reduce((a, b) => a + b, 0) / validPrices.length
      : 100000;

    // Generate trust scores and analysis
    for (const listing of allListings) {
      listing.trustScore = generateTrustScore(listing, averagePrice);
      listing.analysis = generateAnalysis(listing, averagePrice);
    }

    // Deduplicate and sort
    const uniqueListings = deduplicateListings(allListings);
    uniqueListings.sort((a, b) => b.trustScore - a.trustScore);

    console.log(`Total unique listings: ${uniqueListings.length}`);

    return new Response(
      JSON.stringify({
        listings: uniqueListings,
        metadata: {
          totalFound: uniqueListings.length,
          searchQuery: `${searchBrand} ${model}`.trim(),
          averagePrice: Math.round(averagePrice),
          platforms: PLATFORMS.map((p) => p.displayName),
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in search-vehicles:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", details: String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
