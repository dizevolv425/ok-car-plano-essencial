import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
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
  title?: string;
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
    honda: "from-red-500/30 to-red-600/40",
    toyota: "from-red-600/30 to-gray-500/40",
    volkswagen: "from-blue-500/30 to-blue-600/40",
    chevrolet: "from-yellow-500/30 to-yellow-600/40",
    ford: "from-blue-600/30 to-blue-700/40",
    fiat: "from-red-500/30 to-red-400/40",
    hyundai: "from-blue-400/30 to-blue-500/40",
    jeep: "from-green-600/30 to-green-700/40",
    nissan: "from-red-500/30 to-gray-500/40",
    renault: "from-yellow-400/30 to-yellow-500/40",
    bmw: "from-blue-500/30 to-white/30",
    mercedes: "from-gray-400/30 to-gray-600/40",
    audi: "from-gray-500/30 to-red-500/30",
  };

  for (const [key, gradient] of Object.entries(brandColors)) {
    if (brandLower.includes(key)) {
      return gradient;
    }
  }
  return "from-muted/60 to-muted/80";
};

// Get glow class based on score
const getScoreGlowClass = (score: number) => {
  if (score >= 8) return "card-glow-success";
  if (score >= 6) return "card-glow-primary";
  if (score >= 4) return "card-glow-warning";
  return "card-glow-danger";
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
        return "bg-purple-500/20 text-purple-300 border-purple-500/40";
      case "webmotors":
        return "bg-orange-500/20 text-orange-300 border-orange-500/40";
      case "icarros":
        return "bg-blue-500/20 text-blue-300 border-blue-500/40";
      case "kavak":
        return "bg-teal-500/20 text-teal-300 border-teal-500/40";
      case "mercado livre":
        return "bg-yellow-500/20 text-yellow-300 border-yellow-500/40";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const hasValidImage = vehicle.imageUrl && !imageError;
  const hasMileage = vehicle.mileage !== null && vehicle.mileage !== 0;

  if (isLoading) {
    return (
      <Card className={cn("overflow-hidden bg-card border-border", className)}>
        <div className="relative aspect-video">
          <Skeleton className="w-full h-full bg-muted" />
        </div>
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-3/4 bg-muted" />
          <Skeleton className="h-8 w-1/2 mt-1 bg-muted" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-4 w-16 bg-muted" />
            <Skeleton className="h-4 w-20 bg-muted" />
            <Skeleton className="h-4 w-32 col-span-2 bg-muted" />
          </div>
        </CardContent>
        <CardFooter className="gap-2 pt-0">
          <Skeleton className="h-8 flex-1 bg-muted" />
          <Skeleton className="h-8 flex-1 bg-muted" />
        </CardFooter>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      whileHover={{ y: -6, transition: { duration: 0.2 } }}
    >
      <Card
        className={cn(
          "overflow-hidden transition-all duration-300 border-border", // Removed static bg-card
          "glass card-glow-hover", // Added glass and hover trigger
          getScoreGlowClass(vehicle.score),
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
                  "w-full h-full object-cover transition-all duration-300",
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
              <div className="bg-background/80 backdrop-blur-sm rounded-full p-4">
                {imageError ? (
                  <ImageOff className="w-8 h-8 text-muted-foreground" />
                ) : (
                  <Car className="w-8 h-8 text-muted-foreground" />
                )}
              </div>
              <div className="text-center px-4">
                <p className="text-sm font-medium text-foreground/90">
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
                className={cn("text-xs font-medium backdrop-blur-sm", getPlatformColor(vehicle.sourcePlatform))}
              >
                {vehicle.sourcePlatform}
              </Badge>
            </div>
          )}

          {/* Score overlay */}
          <div className="absolute top-3 right-3 bg-background/95 backdrop-blur-sm rounded-lg p-2 border border-border/50">
            <RiskGauge score={vehicle.score} size="sm" showLabel={false} />
          </div>

          {/* Click to view hint */}
          {vehicle.sourceUrl && hasValidImage && !imageLoading && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 opacity-0 hover:opacity-100 transition-opacity">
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
              <h3 className="font-semibold text-lg leading-tight text-foreground">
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
              hasMileage ? "text-muted-foreground" : "text-warning"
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
            className="flex-1 border-border hover:bg-muted hover:text-foreground"
            onClick={() => onCompare?.(vehicle)}
          >
            Comparar
          </Button>
          <Button
            size="sm"
            className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground"
            onClick={() => onViewDetails?.(vehicle)}
          >
            Ver Análise
          </Button>
          {vehicle.sourceUrl && (
            <Button
              variant="secondary"
              size="sm"
              className="gap-1 font-medium bg-secondary hover:bg-secondary/80"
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
    </motion.div>
  );
}
