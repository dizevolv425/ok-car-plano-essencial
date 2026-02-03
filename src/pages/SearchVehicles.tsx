import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
import { VehicleAIChat } from "@/components/VehicleAIChat";
import { SearchProgress } from "@/components/SearchProgress";
import { StatusBadge } from "@/components/StatusBadge";
import { Search, SlidersHorizontal } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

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
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [searchComplete, setSearchComplete] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [results, setResults] = useState<VehicleData[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  // Form state
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [yearMin, setYearMin] = useState("");
  const [yearMax, setYearMax] = useState("");
  const [state, setState] = useState("");
  const [priceMax, setPriceMax] = useState("");

  // Restore results from sessionStorage on mount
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

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!brand && !model) {
      toast({
        title: "Preencha os filtros",
        description: "Informe pelo menos a marca ou o modelo do veículo.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setHasSearched(true);

    try {
      const { data, error } = await supabase.functions.invoke("search-vehicles", {
        body: {
          brand,
          model,
          yearMin: yearMin ? parseInt(yearMin) : undefined,
          yearMax: yearMax ? parseInt(yearMax) : undefined,
          state,
          priceMax: priceMax ? parseInt(priceMax) : undefined,
        },
      });

      if (error) {
        throw error;
      }

      if (data?.vehicles) {
        setResults(data.vehicles);
        sessionStorage.setItem("searchResults", JSON.stringify(data.vehicles));
        sessionStorage.setItem("searchFilters", JSON.stringify({
          brand, model, yearMin, yearMax, state, priceMax
        }));
        toast({
          title: "Busca concluída",
          description: `Encontramos ${data.vehicles.length} anúncios.`,
        });
      } else {
        setResults([]);
      }
    } catch (error) {
      console.error("Search error:", error);
      toast({
        title: "Erro na busca",
        description: "Não foi possível buscar os veículos. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setSearchComplete(true);
      setTimeout(() => {
        setIsLoading(false);
        setSearchComplete(false);
      }, 600);
    }
  };

  const handleCompare = (vehicle: VehicleData) => {
    const stored = localStorage.getItem("compareVehicles");
    const vehicles: VehicleData[] = stored ? JSON.parse(stored) : [];

    if (vehicles.length >= 3) {
      toast({
        title: "Limite atingido",
        description: "Você já selecionou 3 veículos para comparar.",
        variant: "destructive",
      });
      return;
    }

    if (vehicles.find((v) => v.id === vehicle.id)) {
      toast({
        title: "Veículo já selecionado",
        description: "Este veículo já está na lista de comparação.",
      });
      return;
    }

    vehicles.push(vehicle);
    localStorage.setItem("compareVehicles", JSON.stringify(vehicles));
    toast({
      title: "Adicionado à comparação",
      description: `${vehicle.brand} ${vehicle.model} foi adicionado.`,
    });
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
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Buscar Veículos</h1>
          <p className="text-muted-foreground mt-2">
            Encontre anúncios em múltiplas plataformas com análise automática de
            confiabilidade
          </p>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-1">
            <Card className="sticky top-20 bg-card border-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <CardTitle className="text-lg flex items-center gap-2 text-foreground">
                  <SlidersHorizontal className="w-4 h-4" />
                  Filtros
                </CardTitle>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="h-8 text-muted-foreground hover:text-foreground"
                >
                  Limpar
                </Button>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSearch} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="brand" className="text-foreground">Marca</Label>
                    <Select value={brand} onValueChange={setBrand}>
                      <SelectTrigger id="brand" className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Selecione a marca" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        {popularBrands.map((b) => (
                          <SelectItem key={b} value={b}>
                            {b}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="model" className="text-foreground">Modelo</Label>
                    <Input
                      id="model"
                      placeholder="Ex: Civic, Corolla..."
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-2">
                      <Label htmlFor="yearMin" className="text-foreground">Ano mín.</Label>
                      <Select value={yearMin} onValueChange={setYearMin}>
                        <SelectTrigger id="yearMin" className="bg-input border-border text-foreground">
                          <SelectValue placeholder="De" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border">
                          {years.map((y) => (
                            <SelectItem key={y} value={y.toString()}>
                              {y}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="yearMax" className="text-foreground">Ano máx.</Label>
                      <Select value={yearMax} onValueChange={setYearMax}>
                        <SelectTrigger id="yearMax" className="bg-input border-border text-foreground">
                          <SelectValue placeholder="Até" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border">
                          {years.map((y) => (
                            <SelectItem key={y} value={y.toString()}>
                              {y}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="state" className="text-foreground">Estado</Label>
                    <Select value={state} onValueChange={setState}>
                      <SelectTrigger id="state" className="bg-input border-border text-foreground">
                        <SelectValue placeholder="Todos os estados" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        {states.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="priceMax" className="text-foreground">Preço máximo</Label>
                    <Input
                      id="priceMax"
                      type="number"
                      placeholder="R$ 100.000"
                      value={priceMax}
                      onChange={(e) => setPriceMax(e.target.value)}
                      className="bg-input border-border text-foreground placeholder:text-muted-foreground"
                    />
                  </div>

                  <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" disabled={isLoading}>
                    <Search className="w-4 h-4 mr-2" />
                    {isLoading ? "Buscando..." : "Buscar Veículos"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </aside>

          {/* Results */}
          <div className="lg:col-span-3">
            {isLoading ? (
              <SearchProgress isSearching={isLoading} isComplete={searchComplete} />
            ) : hasSearched && results.length === 0 ? (
              <Card className="p-12 text-center bg-card border-border">
                <div className="space-y-4">
                  <div className="w-16 h-16 rounded-full bg-muted mx-auto flex items-center justify-center">
                    <Search className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground">
                    Nenhum resultado encontrado
                  </h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Tente ajustar os filtros ou buscar por outro modelo de veículo.
                  </p>
                </div>
              </Card>
            ) : results.length > 0 ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <p className="text-muted-foreground">
                    <strong className="text-foreground">{results.length}</strong>{" "}
                    anúncios encontrados
                  </p>
                  <div className="flex gap-2">
                    <StatusBadge variant="success">Análise IA</StatusBadge>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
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
              <Card className="p-12 text-center bg-card border-border">
                <div className="space-y-4">
                  <div className="w-16 h-16 rounded-full bg-accent/20 mx-auto flex items-center justify-center">
                    <Search className="w-8 h-8 text-accent" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground">Comece sua busca</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Use os filtros ao lado para encontrar o carro ideal. Nossa IA
                    vai analisar cada anúncio e identificar riscos.
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>

      <Footer />

      {/* AI Chat Widget */}
      <VehicleAIChat vehicles={results} />
    </div>
  );
}
