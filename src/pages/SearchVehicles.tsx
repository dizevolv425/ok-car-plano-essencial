import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VehicleCard, VehicleData } from "@/components/VehicleCard";
import { SearchProgress } from "@/components/SearchProgress";
import { StatusBadge } from "@/components/StatusBadge";
import { Search, SlidersHorizontal, ArrowUpRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AISearchHero } from "@/components/AISearchHero";
import { AISidebar } from "@/components/AISidebar";
import { cn } from "@/lib/utils";

const popularBrands = [
  "Chevrolet",
  "Fiat",
  "Ford",
  "Honda",
  "Hyundai",
  "Jeep",
  "Nissan",
  "Renault",
  "Toyota",
  "Volkswagen",
];

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 20 }, (_, i) => currentYear - i);

const states = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA",
  "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN",
  "RS", "RO", "RR", "SC", "SP", "SE", "TO"
];

export default function SearchVehicles() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  // UI State
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [searchComplete, setSearchComplete] = useState(false);
  const [results, setResults] = useState<VehicleData[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  // Form state
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [yearMin, setYearMin] = useState("");
  const [yearMax, setYearMax] = useState("");
  const [state, setState] = useState("");
  const [priceMax, setPriceMax] = useState("");

  // Check for AI query param
  useEffect(() => {
    const aiQuery = searchParams.get("ai");
    if (aiQuery) {
      toast({
        title: "Busca Inteligente Ativada",
        description: `IA configurando filtros para: "${aiQuery}"...`,
      });
      // Simulate AI setting filters
      setIsAIOpen(true);
      // In real app, AI would parse query and set filters
      // Mock: auto search
      if (!hasSearched) {
        handleSearch(undefined, true);
      }
    }
  }, [searchParams]);

  // Restore results
  useEffect(() => {
    const savedResults = sessionStorage.getItem("searchResults");
    const savedFilters = sessionStorage.getItem("searchFilters");

    if (savedResults) {
      try {
        setResults(JSON.parse(savedResults));
        setHasSearched(true);
      } catch (e) {
        console.error("Error parsing saved results:", e);
      }
    }

    if (savedFilters) {
      try {
        const filters = JSON.parse(savedFilters);
        setBrand(filters.brand || "");
        setModel(filters.model || "");
        setYearMin(filters.yearMin || "");
        setYearMax(filters.yearMax || "");
        setState(filters.state || "");
        setPriceMax(filters.priceMax || "");
      } catch (e) {
        console.error("Error parsing saved filters:", e);
      }
    }
  }, []);

  const handleSearch = async (e?: React.FormEvent, isAuto = false) => {
    e?.preventDefault();

    if (!isAuto && !brand && !model && !searchParams.get("ai")) {
      toast({
        title: "Preencha os filtros",
        description: "Informe pelo menos a marca ou o modelo do veículo.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setSearchComplete(false);
    setResults([]);

    // Save filters
    sessionStorage.setItem("searchFilters", JSON.stringify({
      brand, model, yearMin, yearMax, state, priceMax
    }));

    try {
      // Mock API call delay
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Mock results
      const mockResults: VehicleData[] = Array.from({ length: 6 }).map((_, i) => ({
        id: `mock-${Date.now()}-${i}`,
        title: `${brand || "Honda"} ${model || "Civic"} ${2020 + i} Touring`,
        price: 85000 + i * 5000,
        year: 2020 + (i % 3),
        mileage: 45000 + i * 10000,
        location: state || "SP",
        image: "https://images.unsplash.com/photo-1570733117311-d990c3816c47?q=80&w=2670&auto=format&fit=crop",
        source: "WebMotors",
        link: "#",
        score: Math.max(2, Math.min(10, 8.5 - i * 0.5 + Math.random())),
        brand: brand || "Honda",
        model: model || "Civic",
        analysis: {
          price_rating: i % 2 === 0 ? "good" : "fair",
          mileage_rating: i < 2 ? "excellent" : "good",
          overall_risk: i > 3 ? "medium" : "low",
        },
        alerts: [],
        highlights: [],
      }));

      setResults(mockResults);
      setSearchComplete(true);
      setHasSearched(true);
      sessionStorage.setItem("searchResults", JSON.stringify(mockResults));

      if (isAuto || searchParams.get("ai")) {
        setIsAIOpen(true);
      }
    } catch (error) {
      toast({
        title: "Erro na busca",
        description: "Não foi possível buscar veículos. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompare = (vehicle: VehicleData) => {
    // ... existing compare logic
    const stored = localStorage.getItem("compareVehicles");
    const vehicles: VehicleData[] = stored ? JSON.parse(stored) : [];
    if (vehicles.length >= 3) {
      toast({ title: "Limite atingido", description: "Máximo 3 veículos.", variant: "destructive" });
      return;
    }
    if (vehicles.find((v) => v.id === vehicle.id)) {
      toast({ title: "Já selecionado", description: "Veículo já está na lista." });
      return;
    }
    vehicles.push(vehicle);
    localStorage.setItem("compareVehicles", JSON.stringify(vehicles));
    toast({ title: "Adicionado", description: `${vehicle.model} adicionado à comparação.` });
  };

  const handleViewDetails = (vehicle: VehicleData) => {
    sessionStorage.setItem("analysisVehicle", JSON.stringify(vehicle));
    navigate(`/analise/${vehicle.id}`);
  };

  const clearFilters = () => {
    setBrand("");
    setModel("");
    setYearMin("");
    setYearMax("");
    setState("");
    setPriceMax("");
    setResults([]);
    setHasSearched(false);
    sessionStorage.removeItem("searchResults");
    sessionStorage.removeItem("searchFilters");
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-background">
      <Header />

      <div className="flex flex-1 overflow-hidden relative">
        {/* Main Scrollable Content */}
        <main className="flex-1 overflow-y-auto scroll-smooth">
          <div className="container py-8 pb-32">

            {/* AI Search Header */}
            <div className="mb-10">
              <AISearchHero
                onSearch={(q) => {
                  toast({ title: "Busca com IA", description: `Buscando "${q}"...` });
                  handleSearch(undefined, true);
                }}
              />
            </div>

            <div className="grid lg:grid-cols-4 gap-6">
              {/* Filters Sidebar */}
              <aside className="lg:col-span-1">
                <Card className="sticky top-6 glass border-border/50">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-primary" />
                      Filtros
                    </CardTitle>
                    <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 text-xs">
                      Limpar
                    </Button>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleSearch} className="space-y-4">
                      {/* Filter fields ... */}
                      <div className="space-y-2">
                        <Label>Marca</Label>
                        <Select value={brand} onValueChange={setBrand}>
                          <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
                          <SelectContent>
                            {popularBrands.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Modelo</Label>
                        <Input value={model} onChange={e => setModel(e.target.value)} placeholder="Ex: Civic" />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-2">
                          <Label>Ano min</Label>
                          <Select value={yearMin} onValueChange={setYearMin}>
                            <SelectTrigger><SelectValue placeholder="De" /></SelectTrigger>
                            <SelectContent>{years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label>Ano max</Label>
                          <Select value={yearMax} onValueChange={setYearMax}>
                            <SelectTrigger><SelectValue placeholder="Até" /></SelectTrigger>
                            <SelectContent>{years.map(y => <SelectItem key={y} value={y.toString()}>{y}</SelectItem>)}</SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Button type="submit" className="w-full gradient-emerald hover:brightness-110 border-0" disabled={isLoading}>
                        <Search className="w-4 h-4 mr-2" />
                        {isLoading ? "Buscando..." : "Aplicar Filtros"}
                      </Button>
                    </form>
                  </CardContent>
                </Card>
              </aside>

              {/* Results Grid */}
              <div className="lg:col-span-3">
                {isLoading ? (
                  <SearchProgress isSearching={isLoading} isComplete={searchComplete} />
                ) : hasSearched && results.length === 0 ? (
                  <Card className="p-12 text-center glass border-dashed">
                    <div className="w-16 h-16 rounded-full bg-muted mx-auto flex items-center justify-center mb-4">
                      <Search className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-medium">Nenhum veículo encontrado</h3>
                    <p className="text-muted-foreground mt-2">Tente termos mais genéricos.</p>
                  </Card>
                ) : results.length > 0 ? (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between bg-card/50 p-3 rounded-lg border border-border/50">
                      <p className="text-sm text-muted-foreground">
                        Encontrados <strong className="text-foreground">{results.length}</strong> veículos
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground hidden sm:inline">Ordenado por:</span>
                        <Select defaultValue="relevance">
                          <SelectTrigger className="h-8 w-[140px] text-xs">
                            <SelectValue placeholder="Relevância" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="relevance">Relevância IA</SelectItem>
                            <SelectItem value="price_asc">Menor Preço</SelectItem>
                            <SelectItem value="score_desc">Melhor Score</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Responsive Grid that adapts when sidebar is open */}
                    <div className={cn(
                      "grid gap-6 transition-all duration-300",
                      // If sidebar is open, show fewer cols on large screens to avoid squeezing
                      isAIOpen ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
                    )}>
                      {results.map((vehicle) => (
                        <VehicleCard
                          key={vehicle.id}
                          vehicle={vehicle}
                          onCompare={handleCompare}
                          onViewDetails={handleViewDetails}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-20 opacity-50">
                    <Search className="w-16 h-16 mx-auto mb-4" />
                    <p>Use a busca para encontrar veículos</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          <Footer />
        </main>

        {/* AI Sidebar */}
        <div className={cn(
          "transition-all duration-300 ease-in-out border-l border-border/50 bg-background/95 backdrop-blur z-30",
          isAIOpen ? "w-[380px] opacity-100 translate-x-0" : "w-0 opacity-0 translate-x-full overflow-hidden"
        )}>
          <AISidebar
            vehicles={results}
            isOpen={isAIOpen}
            onToggle={() => setIsAIOpen(!isAIOpen)}
            className="h-full w-full"
          />
        </div>

        {/* Toggle Button Floating when sidebar closed */}
        {!isAIOpen && results.length > 0 && (
          <Button
            onClick={() => setIsAIOpen(true)}
            className="fixed right-0 top-1/2 -translate-y-1/2 shadow-xl z-40 rounded-l-xl rounded-r-none h-auto py-4 pl-3 pr-2 bg-gradient-to-r from-purple-600 to-pink-600 border-0"
          >
            <div className="flex flex-col items-center gap-2 text-xs font-semibold text-white writing-mode-vertical">
              <span className="writing-mode-vertical" style={{ writingMode: 'vertical-rl' }}>Auto IA</span>
              <ArrowUpRight className="w-4 h-4" />
            </div>
          </Button>
        )}
      </div>
    </div>
  );
}
