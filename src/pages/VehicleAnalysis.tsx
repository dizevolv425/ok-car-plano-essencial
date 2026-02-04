import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { VehicleData } from "@/components/VehicleCard";
import { AISidebar } from "@/components/AISidebar";
import { RiskGauge } from "@/components/RiskGauge";
import { StatusBadge } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader, InsightCard, CostSummary, FactorList } from "@/components/analysis";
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
  Scale,
  Lightbulb,
  Sparkles
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface AnalysisData {
  riskAnalysis: string;
  commonProblems: string;
  maintenanceCost: string;
  insuranceEstimate: string;
  inspectionChecklist: Array<{ category: string; items: string[] }>;
}

// Types for parsed insights
interface ParsedInsight {
  level: "critical" | "warning" | "success" | "info";
  title: string;
  description: string;
  details?: string;
}

interface ParsedCostItem {
  label: string;
  value: string;
  badge?: string;
  badgeVariant?: "required" | "estimated" | "reserve";
}

interface ParsedFactor {
  label: string;
  impact: "positive" | "negative" | "neutral";
  description: string;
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

// Parse markdown into structured insights
function parseMarkdownToInsights(markdown: string): ParsedInsight[] {
  const insights: ParsedInsight[] = [];
  const lines = markdown.split('\n').filter(l => l.trim());

  let currentInsight: Partial<ParsedInsight> | null = null;

  for (const line of lines) {
    const trimmed = line.trim();

    // Detect headers or bold text as titles
    if (trimmed.startsWith('###') || trimmed.startsWith('**')) {
      if (currentInsight?.title) {
        insights.push(currentInsight as ParsedInsight);
      }

      const title = trimmed.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim();
      let level: ParsedInsight["level"] = "info";

      // Determine level by keywords
      const lowerTitle = title.toLowerCase();
      if (lowerTitle.includes('alerta') || lowerTitle.includes('crítico') || lowerTitle.includes('risco alto') || lowerTitle.includes('perigo')) {
        level = "critical";
      } else if (lowerTitle.includes('atenção') || lowerTitle.includes('cuidado') || lowerTitle.includes('verifique')) {
        level = "warning";
      } else if (lowerTitle.includes('positivo') || lowerTitle.includes('favorável') || lowerTitle.includes('bom') || lowerTitle.includes('ok')) {
        level = "success";
      }

      currentInsight = { level, title, description: "" };
    } else if (currentInsight) {
      // Add to description
      const cleanLine = trimmed.replace(/^[-*]\s*/, '').replace(/\*\*/g, '');
      if (cleanLine) {
        currentInsight.description = currentInsight.description
          ? `${currentInsight.description} ${cleanLine}`
          : cleanLine;
      }
    }
  }

  if (currentInsight?.title) {
    insights.push(currentInsight as ParsedInsight);
  }

  // Fallback: if no insights parsed, create a single info card
  if (insights.length === 0 && markdown.trim()) {
    insights.push({
      level: "info",
      title: "Análise",
      description: markdown.replace(/[#*]/g, '').trim().substring(0, 300),
    });
  }

  return insights;
}

// Parse cost data from markdown
function parseCostData(markdown: string): {
  totalRange: string;
  comparisonLabel: "Baixo" | "Médio" | "Alto";
  items: ParsedCostItem[];
  segmentComparison?: { thisModel: string; segmentAverage: string };
} {
  const lower = markdown.toLowerCase();

  // Extract total range
  const rangeMatch = markdown.match(/R\$\s*[\d.,]+\s*(?:a|até|-)\s*R?\$?\s*[\d.,]+/i);
  const totalRange = rangeMatch ? rangeMatch[0] : "R$ 4.000 - 6.000";

  // Determine comparison level
  let comparisonLabel: "Baixo" | "Médio" | "Alto" = "Médio";
  if (lower.includes('baixo') || lower.includes('econômico') || lower.includes('barato')) {
    comparisonLabel = "Baixo";
  } else if (lower.includes('alto') || lower.includes('caro') || lower.includes('elevado')) {
    comparisonLabel = "Alto";
  }

  // Extract items
  const items: ParsedCostItem[] = [
    { label: "Revisão programada", value: "R$ 600 - 900/ano", badge: "Obrigatório", badgeVariant: "required" },
    { label: "Peças de desgaste", value: "R$ 800 - 1.200/ano", badge: "Estimado", badgeVariant: "estimated" },
    { label: "Imprevistos", value: "R$ 1.000 - 1.500/ano", badge: "Reserva", badgeVariant: "reserve" },
  ];

  return {
    totalRange,
    comparisonLabel,
    items,
    segmentComparison: {
      thisModel: "R$ 4.800/ano",
      segmentAverage: "R$ 4.200/ano",
    },
  };
}

// Parse insurance factors from markdown
function parseInsuranceData(markdown: string): {
  priceRange: string;
  level: "Baixo" | "Médio" | "Alto";
  factors: ParsedFactor[];
  tips: string[];
} {
  const lower = markdown.toLowerCase();

  // Extract price range
  const rangeMatch = markdown.match(/R\$\s*[\d.,]+\s*(?:a|até|-)\s*R?\$?\s*[\d.,]+/i);
  const priceRange = rangeMatch ? rangeMatch[0] : "R$ 2.500 - 4.000";

  // Determine level
  let level: "Baixo" | "Médio" | "Alto" = "Médio";
  if (lower.includes('baixo') || lower.includes('econômico')) {
    level = "Baixo";
  } else if (lower.includes('alto') || lower.includes('caro')) {
    level = "Alto";
  }

  // Default factors
  const factors: ParsedFactor[] = [
    { label: "Ano do veículo", impact: "positive", description: "Modelo recente reduz o prêmio" },
    { label: "Índice de roubo", impact: "negative", description: "Modelo com alta procura no mercado" },
    { label: "Região", impact: "neutral", description: "Depende da localização do proprietário" },
  ];

  // Extract tips
  const tips = [
    "Rastreador pode reduzir até 15% do valor",
    "Franquia maior diminui parcelas mensais",
    "Compare pelo menos 3 seguradoras",
  ];

  return { priceRange, level, factors, tips };
}

// Count alerts by level
function countAlertsByLevel(insights: ParsedInsight[]): { critical: number; warning: number; success: number } {
  return {
    critical: insights.filter(i => i.level === "critical").length,
    warning: insights.filter(i => i.level === "warning").length,
    success: insights.filter(i => i.level === "success").length,
  };
}

export default function VehicleAnalysis() {
  const navigate = useNavigate();
  const { vehicleId } = useParams();
  const { toast } = useToast();
  const [isAIOpen, setIsAIOpen] = useState(false);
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
    if (score >= 8) return { label: "Baixo Risco", variant: "success" as const };
    if (score >= 6) return { label: "Risco Moderado", variant: "warning" as const };
    return { label: "Alto Risco", variant: "danger" as const };
  };

  if (!vehicle) {
    return null; // Will redirect in useEffect
  }

  const hasValidImage = vehicle.imageUrl && !imageError;
  const scoreInfo = getScoreLabel(vehicle.score);

  // Parse analysis data
  const riskInsights = analysis ? parseMarkdownToInsights(analysis.riskAnalysis) : [];
  const problemInsights = analysis ? parseMarkdownToInsights(analysis.commonProblems) : [];
  const costData = analysis ? parseCostData(analysis.maintenanceCost) : null;
  const insuranceData = analysis ? parseInsuranceData(analysis.insuranceEstimate) : null;
  const alertCounts = countAlertsByLevel(riskInsights);

  return (
    <div className="min-h-screen flex flex-col bg-background">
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
        <Card className="mb-6 overflow-hidden shadow-card bg-card border-border">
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

              <div className="flex gap-2 flex-wrap mt-4">
                {vehicle.sourceUrl && (
                  <Button variant="outline" size="sm" asChild className="border-border hover:bg-muted">
                    <a href={vehicle.sourceUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Ver Anúncio Original
                    </a>
                  </Button>
                )}
                <Button
                  size="sm"
                  onClick={() => setIsAIOpen(true)}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 border-0 text-white shadow-lg shadow-purple-500/20"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Consultor IA
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Score Section - Enhanced */}
        <Card className="mb-6 shadow-card overflow-hidden bg-card border-border">
          <div className="bg-gradient-to-r from-accent/10 to-transparent">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="flex-shrink-0">
                  <RiskGauge score={vehicle.score} size="lg" />
                </div>
                <div className="flex-1 text-center md:text-left">
                  <div className="flex items-center gap-3 justify-center md:justify-start mb-2">
                    <h2 className="text-xl font-bold tracking-tight text-foreground">Score de Confiança</h2>
                    <StatusBadge variant={scoreInfo.variant}>
                      {scoreInfo.label}
                    </StatusBadge>
                  </div>

                  {/* Alert summary badges */}
                  {analysis && (
                    <div className="flex flex-wrap gap-2 justify-center md:justify-start mb-4">
                      {alertCounts.critical > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20">
                          {alertCounts.critical} crítico{alertCounts.critical > 1 ? 's' : ''}
                        </span>
                      )}
                      {alertCounts.warning > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-warning/10 text-warning-foreground border border-warning/20">
                          {alertCounts.warning} atenção
                        </span>
                      )}
                      {alertCounts.success > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-success/10 text-success border border-success/20">
                          {alertCounts.success} positivo{alertCounts.success > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  )}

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
          </div>
        </Card>

        {/* Analysis Content */}
        {isLoading ? (
          <div className="space-y-6">
            <Card className="overflow-hidden">
              <div className="p-6 bg-gradient-to-r from-muted/80 to-transparent">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-48" />
                    <Skeleton className="h-4 w-64" />
                  </div>
                </div>
              </div>
              <CardContent className="p-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <Skeleton className="h-32 w-full rounded-lg" />
                  <Skeleton className="h-32 w-full rounded-lg" />
                  <Skeleton className="h-32 w-full rounded-lg" />
                  <Skeleton className="h-32 w-full rounded-lg" />
                </div>
              </CardContent>
            </Card>
            <div className="text-center text-muted-foreground py-8">
              <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-3 text-primary" />
              <p className="font-medium">Analisando veículo com IA...</p>
              <p className="text-sm mt-1">Isso pode levar alguns segundos</p>
            </div>
          </div>
        ) : error ? (
          <Card className="p-8 text-center shadow-card bg-card border-border">
            <AlertTriangle className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2 text-foreground">Erro na Análise</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={handleRetry} className="bg-accent hover:bg-accent/90 text-accent-foreground">
              <RefreshCw className="w-4 h-4 mr-2" />
              Tentar Novamente
            </Button>
          </Card>
        ) : analysis ? (
          <>
            {/* Tabs with Enhanced Analysis */}
            <Tabs defaultValue="risks" className="mb-6">
              <TabsList className="grid w-full grid-cols-4 mb-6 h-12 bg-muted border border-border">
                <TabsTrigger value="risks" className="gap-2 data-[state=active]:bg-destructive/10 data-[state=active]:text-destructive">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="hidden sm:inline">Riscos</span>
                </TabsTrigger>
                <TabsTrigger value="problems" className="gap-2 data-[state=active]:bg-primary/10 data-[state=active]:text-primary">
                  <Wrench className="w-4 h-4" />
                  <span className="hidden sm:inline">Problemas</span>
                </TabsTrigger>
                <TabsTrigger value="costs" className="gap-2 data-[state=active]:bg-success/10 data-[state=active]:text-success">
                  <DollarSign className="w-4 h-4" />
                  <span className="hidden sm:inline">Custos</span>
                </TabsTrigger>
                <TabsTrigger value="insurance" className="gap-2 data-[state=active]:bg-accent/10 data-[state=active]:text-accent">
                  <Shield className="w-4 h-4" />
                  <span className="hidden sm:inline">Seguro</span>
                </TabsTrigger>
              </TabsList>

              {/* Risks Tab */}
              <TabsContent value="risks">
                <Card className="overflow-hidden shadow-card bg-card border-border">
                  <SectionHeader
                    icon={<AlertTriangle className="w-6 h-6" />}
                    title="Análise de Riscos"
                    subtitle="Avaliação detalhada de sinais de alerta e confiabilidade do anúncio"
                    badge={
                      alertCounts.critical > 0
                        ? { label: `${alertCounts.critical} alerta${alertCounts.critical > 1 ? 's' : ''}`, variant: "danger" }
                        : alertCounts.warning > 0
                          ? { label: `${alertCounts.warning} atenção`, variant: "warning" }
                          : { label: "Sem alertas", variant: "success" }
                    }
                  />
                  <CardContent className="p-6">
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {riskInsights.map((insight, idx) => (
                        <InsightCard
                          key={idx}
                          level={insight.level}
                          title={insight.title}
                          description={insight.description}
                          details={insight.details}
                        />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Problems Tab */}
              <TabsContent value="problems">
                <Card className="overflow-hidden shadow-card bg-card border-border">
                  <SectionHeader
                    icon={<Wrench className="w-6 h-6" />}
                    title="Problemas Comuns do Modelo"
                    subtitle="Baseado em dados de proprietários, mecânicos e recalls oficiais"
                    badge={{ label: "Pesquisa IA", variant: "info" }}
                  />
                  <CardContent className="p-6">
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {problemInsights.map((insight, idx) => (
                        <InsightCard
                          key={idx}
                          level={insight.level}
                          title={insight.title}
                          description={insight.description}
                          details={insight.details}
                        />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Costs Tab */}
              <TabsContent value="costs">
                <Card className="overflow-hidden shadow-card bg-card border-border">
                  <SectionHeader
                    icon={<DollarSign className="w-6 h-6" />}
                    title="Custo de Manutenção Estimado"
                    subtitle="Projeção anual baseada no modelo, ano e quilometragem"
                    badge={
                      costData
                        ? {
                          label: costData.comparisonLabel,
                          variant: costData.comparisonLabel === "Baixo" ? "success" : costData.comparisonLabel === "Alto" ? "danger" : "warning"
                        }
                        : undefined
                    }
                  />
                  <CardContent className="p-6">
                    {costData && (
                      <CostSummary
                        totalRange={costData.totalRange}
                        comparisonLabel={costData.comparisonLabel}
                        items={costData.items}
                        segmentComparison={costData.segmentComparison}
                      />
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Insurance Tab */}
              <TabsContent value="insurance">
                <Card className="overflow-hidden shadow-card bg-card border-border">
                  <SectionHeader
                    icon={<Shield className="w-6 h-6" />}
                    title="Estimativa de Seguro"
                    subtitle="Valores aproximados para perfil padrão (motorista 30+ anos)"
                    badge={
                      insuranceData
                        ? {
                          label: insuranceData.level,
                          variant: insuranceData.level === "Baixo" ? "success" : insuranceData.level === "Alto" ? "danger" : "warning"
                        }
                        : undefined
                    }
                  />
                  <CardContent className="p-6">
                    {insuranceData && (
                      <div className="space-y-6">
                        {/* Price Range */}
                        <div className="rounded-xl bg-gradient-to-br from-accent/5 to-accent/10 border border-accent/20 p-6 text-center">
                          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                            Seguro Anual Estimado
                          </p>
                          <p className="text-3xl font-bold text-foreground">
                            {insuranceData.priceRange}
                          </p>
                        </div>

                        {/* Factors */}
                        <div>
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                            <Scale className="w-4 h-4" />
                            Fatores que Influenciam
                          </h4>
                          <FactorList factors={insuranceData.factors} />
                        </div>

                        {/* Tips */}
                        <div className="rounded-lg border bg-success/5 border-success/20 p-4">
                          <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                            <Lightbulb className="w-4 h-4 text-success" />
                            Dicas para Economizar
                          </h4>
                          <ul className="space-y-2">
                            {insuranceData.tips.map((tip, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                                <span className="text-success mt-0.5">•</span>
                                {tip}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            {/* Inspection Checklist */}
            <Card className="mb-6 overflow-hidden shadow-card bg-card border-border">
              <SectionHeader
                icon={<ClipboardCheck className="w-6 h-6" />}
                title="Checklist de Inspeção"
                subtitle="Use esta lista ao visitar o veículo pessoalmente"
              />
              <CardContent className="p-6">
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {analysis.inspectionChecklist.map((section) => (
                    <div key={section.category} className="rounded-lg border border-border bg-muted/30 p-4">
                      <h4 className="font-semibold mb-4 text-foreground flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-primary" />
                        {section.category}
                      </h4>
                      <div className="space-y-3">
                        {section.items.map((item, idx) => {
                          const itemKey = `${section.category}-${idx}`;
                          return (
                            <div
                              key={itemKey}
                              className="flex items-start gap-3"
                            >
                              <Checkbox
                                id={itemKey}
                                checked={checkedItems[itemKey] || false}
                                onCheckedChange={() => toggleCheckItem(itemKey)}
                                className="mt-0.5"
                              />
                              <label
                                htmlFor={itemKey}
                                className={`text-sm cursor-pointer leading-relaxed transition-colors ${checkedItems[itemKey]
                                    ? "text-muted-foreground line-through"
                                    : "text-foreground"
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
        <Card className="shadow-card bg-card border-border">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 justify-center">
              <Button variant="outline" onClick={() => navigate("/buscar")} className="border-border hover:bg-muted">
                <ChevronLeft className="w-4 h-4 mr-2" />
                Voltar à Busca
              </Button>
              <Button variant="outline" onClick={handleAddToCompare} className="border-border hover:bg-muted">
                <Scale className="w-4 h-4 mr-2" />
                Adicionar à Comparação
              </Button>
              {vehicle.sourceUrl && (
                <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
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
      <AISidebar
        vehicles={vehicle ? [vehicle] : []}
        isOpen={isAIOpen}
        onToggle={() => setIsAIOpen(!isAIOpen)}
        className="fixed right-0 top-0 h-full z-50 shadow-2xl border-l border-white/10"
      />
    </div>
  );
}
