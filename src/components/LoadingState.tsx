import { cn } from "@/lib/utils";
import { Loader2, Search, FileSearch, Car } from "lucide-react";

type LoadingVariant = "default" | "search" | "analysis" | "vehicle";

interface LoadingStateProps {
  variant?: LoadingVariant;
  message?: string;
  className?: string;
}

const variantConfig: Record<LoadingVariant, { icon: React.ReactNode; defaultMessage: string }> = {
  default: {
    icon: <Loader2 className="w-8 h-8 animate-spin text-accent" />,
    defaultMessage: "Carregando...",
  },
  search: {
    icon: <Search className="w-8 h-8 animate-pulse-slow text-accent" />,
    defaultMessage: "Buscando anúncios em múltiplas fontes...",
  },
  analysis: {
    icon: <FileSearch className="w-8 h-8 animate-pulse-slow text-accent" />,
    defaultMessage: "Analisando anúncio com IA...",
  },
  vehicle: {
    icon: <Car className="w-8 h-8 animate-pulse-slow text-accent" />,
    defaultMessage: "Consultando histórico do veículo...",
  },
};

export function LoadingState({ variant = "default", message, className }: LoadingStateProps) {
  const config = variantConfig[variant];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 py-12",
        className
      )}
    >
      <div className="relative">
        {/* Decorative ring */}
        <div className="absolute inset-0 rounded-full bg-accent/10 animate-ping" />
        <div className="relative p-4 rounded-full bg-accent/5">
          {config.icon}
        </div>
      </div>
      
      <div className="text-center space-y-1">
        <p className="text-muted-foreground font-medium">
          {message || config.defaultMessage}
        </p>
        <div className="flex items-center justify-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce" style={{ animationDelay: "0ms" }} />
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce" style={{ animationDelay: "150ms" }} />
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
    </div>
  );
}
