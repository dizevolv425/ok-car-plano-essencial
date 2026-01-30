import { cn } from "@/lib/utils";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { RiskGauge } from "@/components/RiskGauge";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Gauge, Calendar, ExternalLink, Car, ImageOff } from "lucide-react";
import { useState } from "react";

export interface VehicleData {
  id: string;
  title?: string; // Original listing title
  brand: string;
  model: string;
  year: number;
  price: number;
  mileage: number | null;
  location: string;
  imageUrl?: string | null;
  score: number;
  alerts: string[];
  highlights: string[];
  sourceUrl?: string | null;
  sourcePlatform?: string | null;
}

interface VehicleCardProps {
  vehicle: VehicleData;
  onCompare?: (vehicle: VehicleData) => void;
  onViewDetails?: (vehicle: VehicleData) => void;
  isSelected?: boolean;
  className?: string;
  isLoading?: boolean;
}

const formatPrice = (price: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
  }).format(price);
};

const formatMileage = (km: number | null) => {
  if (km === null || km === 0) {
    return "Km não informada";
  }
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
    bmw: "from-blue-500/20 to-white/20",
    mercedes: "from-gray-400/20 to-gray-600/30",
    audi: "from-gray-500/20 to-red-500/20",
  };
  
  for (const [key, gradient] of Object.entries(brandColors)) {
    if (brandLower.includes(key)) {
      return gradient;
    }
  }
  return "from-muted/50 to-muted";
};

export function VehicleCard({
  vehicle,
  onCompare,
  onViewDetails,
  isSelected,
  className,
  isLoading,
}: VehicleCardProps) {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const handleImageClick = () => {
    if (vehicle.sourceUrl) {
      window.open(vehicle.sourceUrl, "_blank", "noopener,noreferrer");
    }
  };

  const getPlatformColor = (platform?: string | null) => {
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

  const hasValidImage = vehicle.imageUrl && !imageError;
  const hasMileage = vehicle.mileage !== null && vehicle.mileage !== 0;

  if (isLoading) {
    return (
      <Card className={cn("overflow-hidden", className)}>
        <div className="relative aspect-video">
          <Skeleton className="w-full h-full" />
        </div>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-8 w-1/2 mt-1" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-32 col-span-2" />
          </div>
        </CardContent>
        <CardFooter className="gap-2 pt-0">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 flex-1" />
        </CardFooter>
      </Card>
    );
  }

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
        {hasValidImage ? (
          <>
            {imageLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-muted">
                <Skeleton className="w-full h-full" />
              </div>
            )}
            <img
              src={vehicle.imageUrl!}
              alt={`${vehicle.brand} ${vehicle.model} ${vehicle.year}`}
              className={cn(
                "w-full h-full object-cover transition-all duration-200",
                vehicle.sourceUrl && "cursor-pointer hover:scale-105",
                imageLoading && "opacity-0"
              )}
              onClick={handleImageClick}
              onLoad={() => setImageLoading(false)}
              onError={() => {
                setImageError(true);
                setImageLoading(false);
              }}
            />
          </>
        ) : (
          <div 
            className={cn(
              "w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br",
              getBrandGradient(vehicle.brand),
              vehicle.sourceUrl && "cursor-pointer hover:opacity-80 transition-opacity"
            )}
            onClick={handleImageClick}
          >
            <div className="bg-background/60 backdrop-blur-sm rounded-full p-4">
              {imageError ? (
                <ImageOff className="w-8 h-8 text-muted-foreground" />
              ) : (
                <Car className="w-8 h-8 text-muted-foreground" />
              )}
            </div>
            <div className="text-center px-4">
              <p className="text-sm font-medium text-foreground/80">
                {vehicle.brand} {vehicle.model}
              </p>
              {vehicle.sourceUrl && (
                <p className="text-xs text-muted-foreground mt-1 flex items-center justify-center gap-1">
                  <ExternalLink className="w-3 h-3" />
                  Ver fotos no anúncio original
                </p>
              )}
            </div>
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

        {/* Click to view hint - only show when image is loaded */}
        {vehicle.sourceUrl && hasValidImage && !imageLoading && (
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
              {vehicle.title || `${vehicle.brand} ${vehicle.model}`}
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
          <div className={cn(
            "flex items-center gap-2",
            hasMileage ? "text-muted-foreground" : "text-amber-600"
          )}>
            <Gauge className="w-4 h-4" />
            <span className={cn(!hasMileage && "text-xs")}>
              {formatMileage(vehicle.mileage)}
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground col-span-2">
            <MapPin className="w-4 h-4" />
            <span className="truncate">{vehicle.location || "Localização não informada"}</span>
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
            className="gap-1 font-medium"
            asChild
          >
            <a href={vehicle.sourceUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="w-4 h-4" />
              Ver
            </a>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
