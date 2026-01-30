import { cn } from "@/lib/utils";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { RiskGauge } from "@/components/RiskGauge";
import { MapPin, Gauge, Calendar, DollarSign, ExternalLink } from "lucide-react";

export interface VehicleData {
  id: string;
  brand: string;
  model: string;
  year: number;
  price: number;
  mileage: number;
  location: string;
  imageUrl?: string;
  score: number;
  alerts: string[];
  highlights: string[];
  sourceUrl?: string;
}

interface VehicleCardProps {
  vehicle: VehicleData;
  onCompare?: (vehicle: VehicleData) => void;
  onViewDetails?: (vehicle: VehicleData) => void;
  isSelected?: boolean;
  className?: string;
}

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

export function VehicleCard({
  vehicle,
  onCompare,
  onViewDetails,
  isSelected,
  className,
}: VehicleCardProps) {
  return (
    <Card
      className={cn(
        "overflow-hidden transition-all duration-200 hover:shadow-card",
        isSelected && "ring-2 ring-accent",
        className
      )}
    >
      {/* Image section */}
      <div className="relative aspect-video bg-muted overflow-hidden">
        {vehicle.imageUrl ? (
          <img
            src={vehicle.imageUrl}
            alt={`${vehicle.brand} ${vehicle.model} ${vehicle.year}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <span className="text-4xl">🚗</span>
          </div>
        )}
        
        {/* Score overlay */}
        <div className="absolute top-3 right-3 bg-background/90 backdrop-blur-sm rounded-lg p-2">
          <RiskGauge score={vehicle.score} size="sm" showLabel={false} />
        </div>
      </div>

      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-lg leading-tight">
              {vehicle.brand} {vehicle.model}
            </h3>
            <p className="text-2xl font-bold text-accent">
              {formatPrice(vehicle.price)}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Vehicle info */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <span>{vehicle.year}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Gauge className="w-4 h-4" />
            <span>{formatMileage(vehicle.mileage)}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground col-span-2">
            <MapPin className="w-4 h-4" />
            <span className="truncate">{vehicle.location}</span>
          </div>
        </div>

        {/* Alerts and highlights */}
        <div className="flex flex-wrap gap-1.5">
          {vehicle.alerts.slice(0, 2).map((alert, idx) => (
            <StatusBadge key={`alert-${idx}`} variant="warning">
              {alert}
            </StatusBadge>
          ))}
          {vehicle.highlights.slice(0, 2).map((highlight, idx) => (
            <StatusBadge key={`highlight-${idx}`} variant="success">
              {highlight}
            </StatusBadge>
          ))}
        </div>
      </CardContent>

      <CardFooter className="gap-2 pt-0">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          onClick={() => onCompare?.(vehicle)}
        >
          Comparar
        </Button>
        <Button
          size="sm"
          className="flex-1"
          onClick={() => onViewDetails?.(vehicle)}
        >
          Ver Análise
        </Button>
        {vehicle.sourceUrl && (
          <Button
            variant="ghost"
            size="sm"
            asChild
          >
            <a href={vehicle.sourceUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-4 h-4" />
            </a>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
