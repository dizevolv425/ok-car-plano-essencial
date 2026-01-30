import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { VehicleData } from "@/components/VehicleCard";
import { VehicleAIChat } from "@/components/VehicleAIChat";
import { RiskGauge } from "@/components/RiskGauge";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  ChevronLeft, 
  ExternalLink, 
  MapPin, 
  Calendar, 
  Gauge, 
  Car, 
  ImageOff,
  AlertTriangle,
  Wrench,
  DollarSign,
  Shield,
  ClipboardCheck,
  RefreshCw,
  Scale
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdown from "react-markdown";

interface AnalysisData {
  riskAnalysis: string;
  commonProblems: string;
  maintenanceCost: string;
  insuranceEstimate: string;
  inspectionChecklist: Array<{ category: string; items: string[] }>;
}

const formatPrice = (price: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(price);
};

const formatMileage = (km: number | null) => {
  if (km === null || km === 0) return "Não informada";
  return new Intl.NumberFormat("pt-BR").format(km) + " km";
};

// Get brand-based gradient color for placeholder
const getBrandGradient = (brand: string) => {
  const brandLower = brand.toLowerCase();
  const brandColors: Record<string, string> = {
    honda: "from-red-500/20 to-red-600/30",
    toyota: "from-red-600/20 to-gray-500/30",
    volkswagen: "from-blue-500/20 to-blue-600/30",
    chevrolet: "from-yellow-500/20 to-yellow-600/30",
    ford: "from-blue-600/20 to-blue-700/30",
    fiat: "from-red-500/20 to-red-400/30",
    hyundai: "from-blue-400/20 to-blue-500/30",
    jeep: "from-green-600/20 to-green-700/30",
    nissan: "from-red-500/20 to-gray-500/30",
    renault: "from-yellow-400/20 to-yellow-500/30",
  };
  
  for (const [key, gradient] of Object.entries(brandColors)) {
    if (brandLower.includes(key)) {
      return gradient;
    }
  }
  return "from-muted/50 to-muted";
};

export default function VehicleAnalysis() {
  const { vehicleId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [vehicle, setVehicle] = useState<VehicleData | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem("analysisVehicle");
    if (stored) {
      try {
        const v = JSON.parse(stored) as VehicleData;
        if (v.id === vehicleId) {
          setVehicle(v);
          fetchAnalysis(v);
          return;
        }
      } catch (e) {
        console.error("Error parsing stored vehicle:", e);
      }
    }
    
    // Vehicle not found - redirect to search
    toast({
      title: "Veículo não encontrado",
      description: "Retornando à página de busca...",
      variant: "destructive",
    });
    navigate("/buscar");
  }, [vehicleId, navigate, toast]);

  const fetchAnalysis = async (v: VehicleData) => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("vehicle-analysis", {
        body: { vehicle: v },
      });

      if (fnError) {
        throw fnError;
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setAnalysis(data);
    } catch (err) {
      console.error("Analysis error:", err);
      setError(err instanceof Error ? err.message : "Erro ao carregar análise");
      toast({
        title: "Erro na análise",
        description: "Não foi possível gerar a análise completa. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetry = () => {
    if (vehicle) {
      fetchAnalysis(vehicle);
    }
  };

  const toggleCheckItem = (itemKey: string) => {
    setCheckedItems((prev) => ({
      ...prev,
      [itemKey]: !prev[itemKey],
    }));
  };

  const handleAddToCompare = () => {
    if (!vehicle) return;
    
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

  const getScoreLabel = (score: number) => {
    if (score >= 8) return { label: "Baixo Risco", color: "text-green-600" };
    if (score >= 6) return { label: "Risco Moderado", color: "text-yellow-600" };
    return { label: "Alto Risco", color: "text-red-600" };
  };

  if (!vehicle) {
    return null; // Will redirect in useEffect
  }

  const hasValidImage = vehicle.imageUrl && !imageError;
  const scoreInfo = getScoreLabel(vehicle.score);

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <Header />

      <main className="flex-1 container py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
          <Link to="/buscar" className="hover:text-foreground transition-colors">
            Buscar
          </Link>
          <ChevronLeft className="w-4 h-4 rotate-180" />
          <span className="text-foreground">Análise</span>
          <ChevronLeft className="w-4 h-4 rotate-180" />
          <span className="text-foreground truncate max-w-[200px]">
            {vehicle.brand} {vehicle.model}
          </span>
        </nav>

        {/* Vehicle Header */}
        <Card className="mb-6 overflow-hidden">
          <div className="md:flex">
            {/* Image */}
            <div className="md:w-1/3 aspect-video md:aspect-auto relative bg-muted">
              {hasValidImage ? (
                <img
                  src={vehicle.imageUrl!}
                  alt={`${vehicle.brand} ${vehicle.model}`}
                  className="w-full h-full object-cover"
                  onError={() => setImageError(true)}
                />
              ) : (
                <div 
                  className={`w-full h-full min-h-[200px] flex flex-col items-center justify-center gap-2 bg-gradient-to-br ${getBrandGradient(vehicle.brand)}`}
                >
                  <div className="bg-background/60 backdrop-blur-sm rounded-full p-4">
                    {imageError ? (
                      <ImageOff className="w-10 h-10 text-muted-foreground" />
                    ) : (
                      <Car className="w-10 h-10 text-muted-foreground" />
                    )}
                  </div>
                </div>
              )}
              
              {/* Platform badge */}
              {vehicle.sourcePlatform && (
                <div className="absolute top-3 left-3">
                  <StatusBadge variant="info">
                    {vehicle.sourcePlatform}
                  </StatusBadge>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="md:w-2/3 p-6">
              <h1 className="text-2xl font-bold mb-2">
                {vehicle.title || `${vehicle.brand} ${vehicle.model}`}
              </h1>
              <p className="text-3xl font-bold text-accent mb-4">
                {formatPrice(vehicle.price)}
              </p>

              <div className="grid sm:grid-cols-3 gap-4 text-sm mb-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="w-4 h-4" />
                  <span>{vehicle.year}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Gauge className="w-4 h-4" />
                  <span>{formatMileage(vehicle.mileage)}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span>{vehicle.location || "Não informada"}</span>
                </div>
              </div>

              {vehicle.sourceUrl && (
                <Button variant="outline" size="sm" asChild>
                  <a href={vehicle.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Ver Anúncio Original
                  </a>
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Score Section */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-shrink-0">
                <RiskGauge score={vehicle.score} size="lg" />
              </div>
              <div className="flex-1 text-center md:text-left">
                <h2 className="text-xl font-semibold mb-1">Score de Confiança</h2>
                <p className={`text-lg font-medium ${scoreInfo.color} mb-3`}>
                  {scoreInfo.label}
                </p>
                
                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                  {vehicle.alerts.map((alert, idx) => (
                    <StatusBadge key={`alert-${idx}`} variant="warning">
                      {alert}
                    </StatusBadge>
                  ))}
                  {vehicle.highlights.map((highlight, idx) => (
                    <StatusBadge key={`highlight-${idx}`} variant="success">
                      {highlight}
                    </StatusBadge>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Analysis Content */}
        {isLoading ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-48" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </CardContent>
            </Card>
            <div className="text-center text-muted-foreground">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2" />
              <p>Analisando veículo com IA...</p>
            </div>
          </div>
        ) : error ? (
          <Card className="p-8 text-center">
            <AlertTriangle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Erro na Análise</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={handleRetry}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          </Card>
        ) : analysis ? (
          <>
            {/* Tabs with Analysis */}
            <Tabs defaultValue="risks" className="mb-6">
              <TabsList className="grid w-full grid-cols-4 mb-4">
                <TabsTrigger value="risks" className="gap-2">
                  <AlertTriangle className="w-4 h-4 hidden sm:inline" />
                  Riscos
                </TabsTrigger>
                <TabsTrigger value="problems" className="gap-2">
                  <Wrench className="w-4 h-4 hidden sm:inline" />
                  Problemas
                </TabsTrigger>
                <TabsTrigger value="costs" className="gap-2">
                  <DollarSign className="w-4 h-4 hidden sm:inline" />
                  Custos
                </TabsTrigger>
                <TabsTrigger value="insurance" className="gap-2">
                  <Shield className="w-4 h-4 hidden sm:inline" />
                  Seguro
                </TabsTrigger>
              </TabsList>

              <TabsContent value="risks">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-warning" />
                      Análise de Riscos
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="prose prose-sm max-w-none dark:prose-invert">
                    <ReactMarkdown>{analysis.riskAnalysis}</ReactMarkdown>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="problems">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Wrench className="w-5 h-5 text-primary" />
                      Problemas Comuns do Modelo
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="prose prose-sm max-w-none dark:prose-invert">
                    <ReactMarkdown>{analysis.commonProblems}</ReactMarkdown>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="costs">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-success" />
                      Custo de Manutenção Estimado
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="prose prose-sm max-w-none dark:prose-invert">
                    <ReactMarkdown>{analysis.maintenanceCost}</ReactMarkdown>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="insurance">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="w-5 h-5 text-accent" />
                      Estimativa de Seguro
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="prose prose-sm max-w-none dark:prose-invert">
                    <ReactMarkdown>{analysis.insuranceEstimate}</ReactMarkdown>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Inspection Checklist */}
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ClipboardCheck className="w-5 h-5 text-accent" />
                  Checklist de Inspeção
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {analysis.inspectionChecklist.map((section) => (
                    <div key={section.category}>
                      <h4 className="font-semibold mb-3">{section.category}</h4>
                      <div className="space-y-2">
                        {section.items.map((item, idx) => {
                          const itemKey = `${section.category}-${idx}`;
                          return (
                            <div
                              key={itemKey}
                              className="flex items-start gap-2"
                            >
                              <Checkbox
                                id={itemKey}
                                checked={checkedItems[itemKey] || false}
                                onCheckedChange={() => toggleCheckItem(itemKey)}
                              />
                              <label
                                htmlFor={itemKey}
                                className={`text-sm cursor-pointer ${
                                  checkedItems[itemKey]
                                    ? "text-muted-foreground line-through"
                                    : ""
                                }`}
                              >
                                {item}
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        ) : null}

        {/* Action Buttons */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 justify-center">
              <Button variant="outline" onClick={() => navigate("/buscar")}>
                <ChevronLeft className="w-4 h-4 mr-2" />
                Voltar à Busca
              </Button>
              <Button variant="outline" onClick={handleAddToCompare}>
                <Scale className="w-4 h-4 mr-2" />
                Adicionar à Comparação
              </Button>
              {vehicle.sourceUrl && (
                <Button asChild>
                  <a href={vehicle.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Ver Anúncio Original
                  </a>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>

      <Footer />

      {/* AI Chat Widget - contextualized to this vehicle */}
      <VehicleAIChat vehicles={vehicle ? [vehicle] : []} />
    </div>
  );
}
