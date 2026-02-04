import { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RiskGauge } from "@/components/RiskGauge";
import { StatusBadge } from "@/components/StatusBadge";
import { VehicleData } from "@/components/VehicleCard";
import {
  X,
  Plus,
  Gauge,
  Calendar,
  MapPin,
  DollarSign,
  Fuel,
  Wrench,
  Trophy,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

const formatPrice = (price: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(price);
};

const formatMileage = (km: number) => {
  return new Intl.NumberFormat("pt-BR").format(km) + " km";
};

type ComparisonMetric = {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  getValue: (v: VehicleData) => string | number;
  compare?: (values: (string | number)[]) => number;
};

const metrics: ComparisonMetric[] = [
  {
    label: "Preço",
    icon: DollarSign,
    getValue: (v) => formatPrice(v.price),
    compare: (values) => {
      const prices = values.map((v) =>
        parseInt(String(v).replace(/\D/g, ""))
      );
      return prices.indexOf(Math.min(...prices));
    },
  },
  {
    label: "Quilometragem",
    icon: Gauge,
    getValue: (v) => formatMileage(v.mileage),
    compare: (values) => {
      const kms = values.map((v) =>
        parseInt(String(v).replace(/\D/g, ""))
      );
      return kms.indexOf(Math.min(...kms));
    },
  },
  {
    label: "Ano",
    icon: Calendar,
    getValue: (v) => v.year,
    compare: (values) => {
      const years = values.map((v) => Number(v));
      return years.indexOf(Math.max(...years));
    },
  },
  {
    label: "Localização",
    icon: MapPin,
    getValue: (v) => v.location,
  },
  {
    label: "Score de Confiança",
    icon: Trophy,
    getValue: (v) => v.score.toFixed(1),
    compare: (values) => {
      const scores = values.map((v) => parseFloat(String(v)));
      return scores.indexOf(Math.max(...scores));
    },
  },
];

export default function CompareVehicles() {
  const [vehicles, setVehicles] = useState<VehicleData[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem("compareVehicles");
    if (stored) {
      setVehicles(JSON.parse(stored));
    }
  }, []);

  const removeVehicle = (id: string) => {
    const updated = vehicles.filter((v) => v.id !== id);
    setVehicles(updated);
    localStorage.setItem("compareVehicles", JSON.stringify(updated));
  };

  const clearAll = () => {
    setVehicles([]);
    localStorage.removeItem("compareVehicles");
  };

  const getBestIndex = (metric: ComparisonMetric): number | null => {
    if (!metric.compare || vehicles.length < 2) return null;
    const values = vehicles.map((v) => metric.getValue(v));
    return metric.compare(values);
  };

  const getBestOverall = (): number | null => {
    if (vehicles.length < 2) return null;
    const ranks = vehicles.map((_, vIndex) => {
      let totalRank = 0;
      let countedMetrics = 0;
      metrics.forEach((m) => {
        if (m.compare) {
          const values = vehicles.map((v) => m.getValue(v));
          const bestIdx = m.compare(values);
          if (bestIdx === vIndex) totalRank += 1;
          countedMetrics++;
        }
      });
      return totalRank / countedMetrics;
    });
    return ranks.indexOf(Math.max(...ranks));
  };

  const bestOverallIndex = getBestOverall();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1 container py-10">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Comparar Veículos</h1>
            <p className="text-muted-foreground mt-2">
              Compare até 3 veículos lado a lado para tomar a melhor decisão
            </p>
          </div>
          {vehicles.length > 0 && (
            <Button variant="outline" onClick={clearAll} className="border-border hover:bg-muted">
              Limpar Tudo
            </Button>
          )}
        </div>

        {vehicles.length >= 2 && bestOverallIndex !== -1 && (
          <Card className="mb-8 border-purple-500/30 bg-purple-500/5 overflow-hidden relative glass">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/10 to-pink-600/10 pointer-events-none" />
            <CardContent className="p-6 relative z-10 flex items-start gap-4">
              <div className="bg-gradient-to-br from-purple-500 to-pink-500 p-3 rounded-xl shadow-lg shadow-purple-500/20 shrink-0">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">Recomendação da IA</h3>
                <p className="text-muted-foreground mt-1 text-sm md:text-base">
                  Baseado na análise técnica e comparativa, o <strong className="text-foreground">{vehicles[bestOverallIndex].brand} {vehicles[bestOverallIndex].model}</strong> é a melhor escolha.
                  {vehicles[bestOverallIndex].score > 8
                    ? " Ele apresenta o maior Score de Confiança e indicadores de segurança superiores."
                    : " Ele oferece o melhor equilíbrio entre preço, ano e quilometragem."}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {vehicles.length === 0 ? (
          <Card className="p-12 text-center bg-card border-border">
            <div className="space-y-4 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-full bg-accent/20 mx-auto flex items-center justify-center">
                <Plus className="w-8 h-8 text-accent" />
              </div>
              <h3 className="text-xl font-semibold text-foreground">
                Nenhum veículo para comparar
              </h3>
              <p className="text-muted-foreground">
                Busque veículos e clique em "Comparar" para adicioná-los aqui.
              </p>
              <Button asChild className="bg-accent hover:bg-accent/90 text-accent-foreground">
                <Link to="/buscar">Buscar Veículos</Link>
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Vehicle Headers */}
            <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${Math.min(vehicles.length + 1, 4)}, 1fr)` }}>
              <div /> {/* Empty cell for labels column */}
              {vehicles.map((vehicle, index) => (
                <Card
                  key={vehicle.id}
                  className={cn(
                    "relative overflow-hidden bg-card border-border",
                    bestOverallIndex === index && "ring-2 ring-accent card-glow-success"
                  )}
                >
                  {bestOverallIndex === index && (
                    <div className="absolute top-0 left-0 right-0 bg-accent text-accent-foreground text-center text-xs font-medium py-1">
                      ✅ Melhor Custo-Benefício
                    </div>
                  )}
                  <CardHeader className={cn("pb-2", bestOverallIndex === index && "pt-8")}>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg text-foreground">
                          {vehicle.brand} {vehicle.model}
                        </CardTitle>
                        <p className="text-2xl font-bold text-accent">
                          {formatPrice(vehicle.price)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => removeVehicle(vehicle.id)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-center">
                      <RiskGauge score={vehicle.score} size="sm" />
                    </div>
                  </CardContent>
                </Card>
              ))}
              {vehicles.length < 3 && (
                <Card className="border-dashed border-border flex items-center justify-center min-h-[200px] bg-card/50">
                  <Button variant="ghost" asChild className="flex-col h-auto py-8 hover:bg-muted">
                    <Link to="/buscar">
                      <Plus className="w-8 h-8 mb-2 text-muted-foreground" />
                      <span className="text-muted-foreground">Adicionar Veículo</span>
                    </Link>
                  </Button>
                </Card>
              )}
            </div>

            {/* Comparison Table */}
            <Card className="bg-card border-border">
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {metrics.map((metric) => {
                    const Icon = metric.icon;
                    const bestIdx = getBestIndex(metric);
                    return (
                      <div
                        key={metric.label}
                        className="grid gap-6 p-4"
                        style={{ gridTemplateColumns: `repeat(${Math.min(vehicles.length + 1, 4)}, 1fr)` }}
                      >
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Icon className="w-4 h-4" />
                          <span className="font-medium">{metric.label}</span>
                        </div>
                        {vehicles.map((vehicle, index) => (
                          <div
                            key={vehicle.id}
                            className={cn(
                              "font-medium text-center py-2 px-3 rounded-lg text-foreground",
                              bestIdx === index && "bg-accent/20 text-accent"
                            )}
                          >
                            {metric.getValue(vehicle)}
                          </div>
                        ))}
                        {vehicles.length < 3 && <div />}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Alerts Section */}
            <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(${vehicles.length}, 1fr)` }}>
              {vehicles.map((vehicle) => (
                <Card key={vehicle.id} className="bg-card border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2 text-foreground">
                      <AlertTriangle className="w-4 h-4 text-warning" />
                      Alertas e Destaques
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {vehicle.alerts.map((alert, idx) => (
                      <StatusBadge key={`alert-${idx}`} variant="warning" className="mr-1">
                        {alert}
                      </StatusBadge>
                    ))}
                    {vehicle.highlights.map((highlight, idx) => (
                      <StatusBadge key={`highlight-${idx}`} variant="success" className="mr-1">
                        {highlight}
                      </StatusBadge>
                    ))}
                    {vehicle.alerts.length === 0 && vehicle.highlights.length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        Nenhum alerta ou destaque identificado.
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
