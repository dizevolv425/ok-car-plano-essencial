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

// Mapeamento de modelos exclusivos para suas marcas
const EXCLUSIVE_MODELS: Record<string, string[]> = {
  'civic': ['honda'],
  'corolla': ['toyota'],
  'gol': ['volkswagen'],
  'onix': ['chevrolet'],
  'polo': ['volkswagen'],
  'hb20': ['hyundai'],
  'renegade': ['jeep'],
  'compass': ['jeep'],
  'kicks': ['nissan'],
  'tracker': ['chevrolet'],
  'creta': ['hyundai'],
  'hilux': ['toyota'],
  's10': ['chevrolet'],
  'ranger': ['ford'],
  'amarok': ['volkswagen'],
  'sentra': ['nissan'],
  'city': ['honda'],
  'fit': ['honda'],
  'hr-v': ['honda'],
  'yaris': ['toyota'],
  'etios': ['toyota'],
  'cruze': ['chevrolet'],
  'spin': ['chevrolet'],
  'toro': ['fiat'],
  'argo': ['fiat'],
  'mobi': ['fiat'],
  'uno': ['fiat'],
  'palio': ['fiat'],
  'strada': ['fiat'],
  'tucson': ['hyundai'],
  'santa fe': ['hyundai'],
  'elantra': ['hyundai'],
  'versa': ['nissan'],
  'march': ['nissan'],
  'frontier': ['nissan'],
  'ecosport': ['ford'],
  'ka': ['ford'],
  'fusion': ['ford'],
  't-cross': ['volkswagen'],
  'virtus': ['volkswagen'],
  'jetta': ['volkswagen'],
  'tiguan': ['volkswagen'],
  'saveiro': ['volkswagen'],
  'fox': ['volkswagen'],
};

// Lista de todas as marcas conhecidas para detecção de incompatibilidade
const ALL_BRANDS = [
  'peugeot', 'renault', 'fiat', 'volkswagen', 'chevrolet', 
  'ford', 'toyota', 'honda', 'hyundai', 'nissan', 'jeep', 
  'bmw', 'mercedes', 'audi', 'kia', 'mitsubishi', 'citroen',
  'suzuki', 'subaru', 'volvo', 'land rover', 'ram', 'chery',
  'jac', 'caoa', 'lifan', 'byd', 'gwm', 'haval'
];

function isValidUrl(url: string | undefined): boolean {
  if (!url || url === '#' || url === '') return false;
  
  // URLs fictícias conhecidas geradas pelo LLM
  const fakePatterns = [
    'example.com',
    'example.org',
    'placeholder',
    'lorem',
    'test.com',
    'fake',
    'sample',
    'listing1',
    'listing2',
    'listing3',
    'dummy',
    'mock',
    // Padrões genéricos criados pelo LLM
    '?link1',
    '?link2', 
    '?link3',
    '?link4',
    '?link5',
    '/link1',
    '/link2',
    '/link3',
  ];
  
  const urlLower = url.toLowerCase();
  if (fakePatterns.some(pattern => urlLower.includes(pattern))) {
    console.log(`URL rejeitada por padrão fake: ${url}`);
    return false;
  }
  
  // Deve começar com http ou https
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return false;
  }
  
  // Verificar estrutura da URL
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;
    const search = urlObj.search;
    
    if (!urlObj.hostname.includes('.')) return false;
    
    // Verificar se é um domínio brasileiro real
    const validDomains = ['icarros', 'webmotors', 'olx', 'mercadolivre', 'kavak', 'seminovos', 'mobiauto', 'carros'];
    const hasValidDomain = validDomains.some(d => urlObj.hostname.includes(d));
    
    if (!hasValidDomain) return false;
    
    // Validações específicas por plataforma
    // Webmotors: URLs genéricas de estoque sem parâmetros específicos são inválidas
    if (urlObj.hostname.includes('webmotors') && pathname.includes('/estoque/') && !search.includes('=')) {
      console.log(`URL Webmotors genérica rejeitada: ${url}`);
      return false;
    }
    
    // OLX: URLs terminam com ID numérico: .../nome-do-anuncio-1234567890
    if (urlObj.hostname.includes('olx')) {
      const hasNumericId = pathname.match(/-\d{6,}$/);
      if (!hasNumericId && !search.includes('q=')) {
        console.log(`URL OLX sem ID numérico rejeitada: ${url}`);
        return false;
      }
    }
    
    return true;
  } catch {
    return false;
  }
}

function isValidImageUrl(url: string | undefined): boolean {
  if (!url || url === '' || url === 'undefined') return false;
  if (url === '/placeholder.svg') return false;
  if (!url.startsWith('http')) return false;
  
  const urlLower = url.toLowerCase();
  
  // Rejeitar domínios fake
  const fakeDomains = ['example.com', 'example.org', 'test.com', 'placeholder.com', 'dummy.com', 'fake.com', 'sample.com'];
  if (fakeDomains.some(d => urlLower.includes(d))) {
    console.log(`Imagem de domínio fake rejeitada: ${url}`);
    return false;
  }
  
  // Rejeitar palavras-chave de placeholder
  if (urlLower.includes('placeholder') || urlLower.includes('/default') || urlLower.includes('/icon') || urlLower.includes('/logo')) {
    console.log(`Imagem placeholder/icon rejeitada: ${url}`);
    return false;
  }
  
  // VALIDAÇÃO 1: Extensão de imagem no final
  const hasImageExtension = /\.(jpg|jpeg|png|webp|gif|avif)(\?.*)?$/i.test(url);
  
  // VALIDAÇÃO 2: Path contém indicador de imagem
  const hasImagePath = /(\/img|\/image|\/foto|\/photo|\/thumb|\/pictures|\/fotos|\/dbimg|\/imgadicional|_fotos|\/photos)/i.test(url);
  
  // VALIDAÇÃO 3: CDN de imagem conhecida (expandida)
  const validImageCDNs = [
    // OLX
    'olxcdn.com',
    'img.olx.com.br',
    'akamaized.net',
    // Webmotors  
    'image.webmotors.com.br',
    'webmotors.com.br/_fotos',
    // Mercado Livre
    'mlstatic.com',
    'http2.mlstatic',
    'meli-image',
    // iCarros
    'img0.icarros.com',
    'img1.icarros.com',
    'icarros.com/dbimg',
    // Kavak
    'img.kavak.services',
    'kavak.com/images',
    // Seminovos
    'seminovos.com.br/fotos',
    'seminovos.com.br/img',
    // CDNs gerais
    'cloudinary.com',
    'amazonaws.com',
    'imgix.net',
    'cloudfront.net',
  ];
  const isFromImageCDN = validImageCDNs.some(cdn => urlLower.includes(cdn));
  
  // Deve satisfazer pelo menos UMA das condições de imagem
  const isImage = hasImageExtension || hasImagePath || isFromImageCDN;
  
  if (!isImage) {
    console.log(`URL não parece ser imagem (sem extensão/path/CDN válida): ${url}`);
    return false;
  }
  
  return true;
}

function buildPlatformUrl(platform: string, brand: string, model: string): string {
  const searchTerm = `${brand} ${model}`.trim();
  const query = encodeURIComponent(searchTerm);
  
  switch (platform) {
    case 'icarros':
      // URL de busca genérica que funciona melhor
      return `https://www.icarros.com.br/ache/listaanuncios.jsp?ord=35&pag=1&sop=esc_2.1_-esc_${encodeURIComponent(brand)}&mession=1&palavra=${encodeURIComponent(model)}`;
    case 'webmotors':
      return `https://www.webmotors.com.br/carros/estoque?tipoveiculo=carros&estadocidade=&marca1=${encodeURIComponent(brand)}&modelo1=${encodeURIComponent(model)}`;
    case 'olx':
      return `https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios?q=${query}`;
    case 'mercadolivre':
      // URL de busca direta
      return `https://lista.mercadolivre.com.br/veiculos/carros-caminhonetes/${query}`;
    case 'kavak':
      return `https://www.kavak.com/br/busca?search=${query}`;
    case 'seminovos':
      return `https://www.seminovos.com.br/carro?q=${query}`;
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
  const maxRetries = 2;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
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
            prompt: `IMPORTANT: Only extract information that is ACTUALLY VISIBLE on the page. Do NOT invent or hallucinate any data.

Extract ONLY real vehicle listings that have ALL of these visible on the page:
- A vehicle photo (not icons, logos, or placeholders)
- A price in Brazilian Real (R$)
- A clickable link to the specific listing

For each REAL listing visible on the page:
- title: the exact vehicle title as shown (brand + model + version)
- price: the exact price shown (e.g., "R$ 89.900" or "89900")
- mileage: kilometers if visible (e.g., "45.000 km") - leave empty if not shown
- year: the year if visible (e.g., "2020" or "2019/2020")
- location: city/state if visible (e.g., "São Paulo - SP")
- imageUrl: the src attribute of the vehicle PHOTO <img> tag - must end with .jpg, .jpeg, .png, .webp or similar image extension. This is NOT the listing URL!
- directUrl: the href attribute of the <a> tag that links to this listing's detail page

CRITICAL RULES:
- imageUrl must be an actual image file URL (ends with .jpg, .webp, .png, etc), NOT the listing page URL
- directUrl is the listing page URL (NOT the image)
- If you cannot find a real image URL, return empty string "" for imageUrl
- If you cannot find the real listing link, return empty string "" for directUrl
- Do NOT use example.com, test.com, placeholder.com or any made-up URLs
- Do NOT invent listings that don't exist on the page
- Do NOT hallucinate or fabricate any data
- Only extract listings for ${brand} ${model} vehicles`,
          },
          timeout: 60000,
          waitFor: 5000,
        }),
      });

      if (!response.ok) {
        if (response.status === 408 && attempt < maxRetries) {
          console.log(`Retry ${attempt + 1} for ${platform}...`);
          continue;
        }
        console.error(`Firecrawl error for ${platform}: ${response.status}`);
        return { listings: [], error: `HTTP ${response.status}` };
      }

      const data = await response.json();
      const listings = data?.data?.extract?.listings || [];
      
      return { listings };
    } catch (error) {
      if (attempt < maxRetries) {
        console.log(`Retry ${attempt + 1} for ${platform} after error...`);
        continue;
      }
      console.error(`Error scraping ${platform}:`, error);
      return { listings: [], error: String(error) };
    }
  }
  
  return { listings: [], error: 'Max retries exceeded' };
}

function parsePrice(priceStr: string | number): number {
  if (typeof priceStr === 'number') {
    // Se for número maior que 10M, provavelmente está em centavos
    if (priceStr > 10000000) {
      return Math.round(priceStr / 100);
    }
    return priceStr;
  }
  
  // Remover "R$" e espaços
  let cleaned = priceStr.replace(/R\$\s*/gi, '').trim();
  
  // Detectar formato brasileiro: 16.200,00 ou 16200,00
  // O último separador antes de 2 dígitos finais é decimal
  const brMatch = cleaned.match(/^([\d.]+),(\d{2})$/);
  if (brMatch) {
    // Formato brasileiro: 16.200,00 → 16200 (ignorar centavos)
    const intPart = brMatch[1].replace(/\./g, '');
    return parseInt(intPart, 10);
  }
  
  // Se não tem vírgula, apenas remover pontos e parsear
  const noSeparators = cleaned.replace(/[^\d]/g, '');
  let value = parseInt(noSeparators, 10) || 0;
  
  // Se valor parecer muito alto (acima de 10M), dividir por 100 (centavos)
  if (value > 10000000) {
    value = Math.round(value / 100);
  }
  
  return value;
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
  listing: { 
    title?: string; 
    price?: string | number; 
    year?: string | number;
    directUrl?: string;
    imageUrl?: string;
  },
  brand: string,
  model: string
): boolean {
  if (!listing.title) return false;
  
  const title = listing.title.toLowerCase();
  const modelLower = model.toLowerCase();
  
  // 1. URL de destino é OBRIGATÓRIA
  if (!listing.directUrl || listing.directUrl === '' || listing.directUrl === 'undefined') {
    console.log(`Rejeitado: Sem URL - ${listing.title}`);
    return false;
  }
  
  // 2. Verificar URL válida (não fictícia) - CRÍTICO
  if (!isValidUrl(listing.directUrl)) {
    console.log(`Rejeitado: URL inválida - ${listing.directUrl}`);
    return false;
  }
  
  // 3. Imagem é OPCIONAL - apenas logar se não tiver
  if (!listing.imageUrl || !isValidImageUrl(listing.imageUrl)) {
    console.log(`Aviso: Sem imagem válida - ${listing.title} (será aceito)`);
    // NÃO rejeitar - continuar processando
  }
  
  // 2. Verificar se contém o modelo buscado
  if (!title.includes(modelLower)) {
    console.log(`Rejeitado: Modelo não encontrado no título - ${listing.title}`);
    return false;
  }
  
  // 3. Verificar se a marca no título é compatível com o modelo
  const exclusiveBrands = EXCLUSIVE_MODELS[modelLower];
  if (exclusiveBrands) {
    // Verificar se o título contém a marca correta
    const titleHasCorrectBrand = exclusiveBrands.some(b => title.includes(b));
    
    // Verificar se o título contém uma marca INCORRETA
    const incompatibleBrands = ALL_BRANDS.filter(b => !exclusiveBrands.includes(b));
    const titleHasWrongBrand = incompatibleBrands.some(b => title.includes(b));
    
    if (titleHasWrongBrand && !titleHasCorrectBrand) {
      console.log(`Rejeitado: Marca incompatível com modelo - ${listing.title}`);
      return false;
    }
  }
  
  // 4. Validar preço - aumentado para 5M
  const price = parsePrice(listing.price || '0');
  if (price < 5000 || price > 5000000) {
    console.log(`Rejeitado: Preço inválido (${price}) - ${listing.title}`);
    return false;
  }
  
  // 5. Validar ano
  const year = parseYear(listing.year || '0');
  const currentYear = new Date().getFullYear();
  if (year < 1990 || year > currentYear + 1) {
    console.log(`Rejeitado: Ano inválido (${year}) - ${listing.title}`);
    return false;
  }
  
  // Validação de imagem já feita no início da função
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

    // Transformar para o formato esperado pelo frontend (VehicleData)
    // Com filtro de segurança final
    const vehicles = uniqueListings
      .filter(listing => {
        // Filtro final de segurança - dupla verificação
        const imgUrl = listing.imageUrl?.toLowerCase() || '';
        const srcUrl = listing.directUrl?.toLowerCase() || '';
        
        // Rejeitar se imagem é de domínio fake
        if (imgUrl.includes('example.com') || imgUrl.includes('test.com') || imgUrl.includes('fake')) {
          console.log(`Filtro final: Removendo ${listing.title} - imagem fictícia`);
          return false;
        }
        
        // Rejeitar URLs com padrões genéricos
        if (srcUrl.includes('?link') || srcUrl.includes('/link1') || srcUrl.includes('/link2') || srcUrl.includes('/link3')) {
          console.log(`Filtro final: Removendo ${listing.title} - URL genérica`);
          return false;
        }
        
        return true;
      })
      .map(listing => {
        // Extrair marca do título
        const titleLower = listing.title.toLowerCase();
        let detectedBrand = searchBrand || '';
        
        // Tentar detectar a marca correta do título
        for (const b of ALL_BRANDS) {
          if (titleLower.includes(b)) {
            detectedBrand = b.charAt(0).toUpperCase() + b.slice(1);
            break;
          }
        }
        
        return {
          id: listing.id,
          title: listing.title, // ORIGINAL TITLE from listing
          brand: detectedBrand,
          model: model,
          year: listing.year,
          price: listing.price,
          mileage: listing.mileage || null,
          location: listing.location,
          imageUrl: isValidImageUrl(listing.imageUrl) ? listing.imageUrl : null,
          score: listing.trustScore,
          alerts: listing.analysis.riskFactors,
          highlights: listing.analysis.positiveFactors,
          sourceUrl: listing.directUrl,
          sourcePlatform: listing.source,
        };
      });

    console.log(`Total unique vehicles: ${vehicles.length}`);

    return new Response(
      JSON.stringify({
        vehicles: vehicles,
        metadata: {
          totalFound: vehicles.length,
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
