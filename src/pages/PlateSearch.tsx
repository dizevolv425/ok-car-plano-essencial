import { useState } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RiskGauge } from "@/components/RiskGauge";
import { StatusBadge } from "@/components/StatusBadge";
import { LoadingState } from "@/components/LoadingState";
import {
  Car,
  Search,
  FileText,
  AlertTriangle,
  CheckCircle,
  Calendar,
  MapPin,
  Fuel,
  Palette,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

type PlateResult = {
  plate: string;
  brand: string;
  model: string;
  year: number;
  color: string;
  fuel: string;
  state: string;
  city: string;
  score: number;
  alerts: string[];
  highlights: string[];
  history: {
    title: string;
    description: string;
    type: "success" | "warning" | "danger" | "info";
  }[];
  recommendation: string;
};

// Validate Brazilian plate format (old: ABC-1234, new: ABC1D23)
const validatePlate = (plate: string): boolean => {
  const cleaned = plate.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const oldFormat = /^[A-Z]{3}[0-9]{4}$/;
  const newFormat = /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/;
  return oldFormat.test(cleaned) || newFormat.test(cleaned);
};

const formatPlate = (plate: string): string => {
  const cleaned = plate.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (cleaned.length === 7) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
  }
  return cleaned;
};

export default function PlateSearch() {
  const { toast } = useToast();
  const [plate, setPlate] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PlateResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!plate.trim()) {
      setError("Digite a placa do veículo.");
      return;
    }

    if (!validatePlate(plate)) {
      setError("Formato de placa inválido. Use ABC-1234 ou ABC1D23.");
      return;
    }

    setIsLoading(true);

    try {
      const { data, error: fnError } = await supabase.functions.invoke(
        "search-plate",
        {
          body: { plate: formatPlate(plate) },
        }
      );

      if (fnError) {
        throw fnError;
      }

      if (data?.result) {
        setResult(data.result);
      } else {
        setError("Não foi possível encontrar informações para esta placa.");
      }
    } catch (err) {
      console.error("Plate search error:", err);
      toast({
        title: "Erro na consulta",
        description: "Não foi possível consultar a placa. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase();
    const cleaned = value.replace(/[^A-Za-z0-9-]/g, "");
    setPlate(cleaned);
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container py-10">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-foreground">Consultar Placa</h1>
            <p className="text-muted-foreground mt-2">
              Verifique o histórico completo do veículo antes de fechar negócio
            </p>
          </div>

          {/* Search Form */}
          <Card className="mb-8 bg-card border-border">
            <CardContent className="pt-6">
              <form onSubmit={handleSearch} className="space-y-4">
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2">
                    <Car className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <Input
                    value={plate}
                    onChange={handlePlateChange}
                    placeholder="Digite a placa (ex: ABC-1234)"
                    className="pl-10 text-center text-2xl font-mono tracking-wider h-14 bg-input border-border text-foreground placeholder:text-muted-foreground focus:ring-accent"
                    maxLength={8}
                  />
                </div>

                {error && (
                  <p className="text-sm text-destructive text-center">{error}</p>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                  disabled={isLoading}
                >
                  <Search className="w-4 h-4 mr-2" />
                  {isLoading ? "Consultando..." : "Consultar Placa"}
                </Button>

                <p className="text-xs text-muted-foreground text-center">
                  Aceitamos placas no formato antigo (ABC-1234) e Mercosul (ABC1D23)
                </p>
              </form>
            </CardContent>
          </Card>

          {/* Loading State */}
          {isLoading && (
            <LoadingState
              variant="vehicle"
              message="Consultando histórico do veículo..."
            />
          )}

          {/* Results */}
          {result && (
            <div className="space-y-6">
              {/* Vehicle Info Card */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground font-mono">
                        {result.plate}
                      </p>
                      <CardTitle className="text-2xl text-foreground">
                        {result.brand} {result.model}
                      </CardTitle>
                    </div>
                    <RiskGauge score={result.score} size="md" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Ano</p>
                        <p className="font-medium text-foreground">{result.year}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Palette className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Cor</p>
                        <p className="font-medium text-foreground">{result.color}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Fuel className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Combustível</p>
                        <p className="font-medium text-foreground">{result.fuel}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Local</p>
                        <p className="font-medium text-foreground">
                          {result.city}, {result.state}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Alerts and Highlights */}
              <div className="grid md:grid-cols-2 gap-6">
                <Card className="bg-card border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2 text-foreground">
                      <CheckCircle className="w-4 h-4 text-accent" />
                      Pontos Positivos
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {result.highlights.length > 0 ? (
                      result.highlights.map((h, idx) => (
                        <StatusBadge key={idx} variant="success" className="mr-1 mb-1">
                          {h}
                        </StatusBadge>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Nenhum destaque identificado.
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card className="bg-card border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2 text-foreground">
                      <AlertTriangle className="w-4 h-4 text-warning" />
                      Pontos de Atenção
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {result.alerts.length > 0 ? (
                      result.alerts.map((a, idx) => (
                        <StatusBadge key={idx} variant="warning" className="mr-1 mb-1">
                          {a}
                        </StatusBadge>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Nenhum alerta identificado.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* History Accordion */}
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2 text-foreground">
                    <FileText className="w-5 h-5" />
                    Histórico Detalhado
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {result.history.map((item, idx) => (
                      <AccordionItem key={idx} value={`item-${idx}`} className="border-border">
                        <AccordionTrigger className="text-foreground hover:text-foreground">
                          <div className="flex items-center gap-2">
                            <StatusBadge variant={item.type} showIcon={false}>
                              {item.type === "success"
                                ? "✓"
                                : item.type === "warning"
                                ? "!"
                                : item.type === "danger"
                                ? "✕"
                                : "i"}
                            </StatusBadge>
                            {item.title}
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <p className="text-muted-foreground">
                            {item.description}
                          </p>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>

              {/* Recommendation */}
              <Card className="border-accent bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg text-foreground">💡 Recomendação</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{result.recommendation}</p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
