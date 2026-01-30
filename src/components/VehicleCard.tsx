import { cn } from "@/lib/utils";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { RiskGauge } from "@/components/RiskGauge";
import { Badge } from "@/components/ui/badge";
import { MapPin, Gauge, Calendar, ExternalLink, Car, AlertTriangle } from "lucide-react";
import { useState } from "react";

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
  sourcePlatform?: string;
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

const formatMileage = (km: number | null | undefined) => {
  if (km === null || km === undefined || km === 0) {
    return null; // Will be treated specially in UI
  }
  return new Intl.NumberFormat("pt-BR").format(km) + " km";
};

export function VehicleCard({
  vehicle,
  onCompare,
  onViewDetails,
  isSelected,
  className,
}: VehicleCardProps) {
  const [imageError, setImageError] = useState(false);

  const handleImageClick = () => {
    if (vehicle.sourceUrl) {
      window.open(vehicle.sourceUrl, "_blank", "noopener,noreferrer");
    }
  };

  const getPlatformColor = (platform?: string) => {
    switch (platform?.toLowerCase()) {
      case "olx":
        return "bg-purple-500/10 text-purple-600 border-purple-500/30";
      case "webmotors":
        return "bg-orange-500/10 text-orange-600 border-orange-500/30";
      case "icarros":
        return "bg-blue-500/10 text-blue-600 border-blue-500/30";
      case "kavak":
        return "bg-teal-500/10 text-teal-600 border-teal-500/30";
      case "mercado livre":
        return "bg-yellow-500/10 text-yellow-700 border-yellow-500/30";
      default:
        return "bg-muted text-muted-foreground border-muted-foreground/30";
    }
  };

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
        {vehicle.imageUrl && !imageError ? (
          <img
            src={vehicle.imageUrl}
            alt={`${vehicle.brand} ${vehicle.model} ${vehicle.year}`}
            className={cn(
              "w-full h-full object-cover transition-transform duration-200",
              vehicle.sourceUrl && "cursor-pointer hover:scale-105"
            )}
            onClick={handleImageClick}
            onError={() => setImageError(true)}
          />
        ) : (
          <div 
            className={cn(
              "w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-muted to-muted/50 gap-2 p-4",
              vehicle.sourceUrl && "cursor-pointer hover:from-muted/80 hover:to-muted/30 transition-colors"
            )}
            onClick={handleImageClick}
          >
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Car className="w-8 h-8 text-primary" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-foreground text-sm">
                {vehicle.brand} {vehicle.model}
              </p>
              <p className="text-xs text-muted-foreground">{vehicle.year}</p>
            </div>
            {vehicle.sourceUrl && (
              <p className="text-xs text-primary flex items-center gap-1 mt-1">
                <ExternalLink className="w-3 h-3" />
                Ver fotos no anúncio original
              </p>
            )}
          </div>
        )}
        
        {/* Platform badge */}
        {vehicle.sourcePlatform && (
          <div className="absolute top-3 left-3">
            <Badge 
              variant="outline" 
              className={cn("text-xs font-medium", getPlatformColor(vehicle.sourcePlatform))}
            >
              {vehicle.sourcePlatform}
            </Badge>
          </div>
        )}
        
        {/* Score overlay */}
        <div className="absolute top-3 right-3 bg-background/90 backdrop-blur-sm rounded-lg p-2">
          <RiskGauge score={vehicle.score} size="sm" showLabel={false} />
        </div>

        {/* Click to view hint */}
        {vehicle.sourceUrl && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 hover:opacity-100 transition-opacity">
            <span className="text-white text-xs flex items-center gap-1 justify-center">
              <ExternalLink className="w-3 h-3" />
              Clique para ver anúncio original
            </span>
          </div>
        )}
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
            {formatMileage(vehicle.mileage) ? (
              <span>{formatMileage(vehicle.mileage)}</span>
            ) : (
              <span className="text-amber-600 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Km não informada
              </span>
            )}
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
            variant="secondary"
            size="sm"
            className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30"
            asChild
          >
            <a href={vehicle.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5">
              <ExternalLink className="w-4 h-4" />
              <span className="text-xs">Ver Anúncio</span>
            </a>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
