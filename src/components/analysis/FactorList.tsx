import { cn } from "@/lib/utils";
import { Plus, Minus, Equal } from "lucide-react";

type FactorImpact = "positive" | "negative" | "neutral";

interface Factor {
  label: string;
  impact: FactorImpact;
  description: string;
}

interface FactorListProps {
  factors: Factor[];
  className?: string;
}

const impactConfig: Record<FactorImpact, {
  icon: React.ReactNode;
  iconClass: string;
  bgClass: string;
  borderClass: string;
}> = {
  positive: {
    icon: <Plus className="w-3.5 h-3.5" />,
    iconClass: "text-success",
    bgClass: "bg-success/10",
    borderClass: "border-success/20",
  },
  negative: {
    icon: <Minus className="w-3.5 h-3.5" />,
    iconClass: "text-destructive",
    bgClass: "bg-destructive/10",
    borderClass: "border-destructive/20",
  },
  neutral: {
    icon: <Equal className="w-3.5 h-3.5" />,
    iconClass: "text-muted-foreground",
    bgClass: "bg-muted",
    borderClass: "border-border",
  },
};

export function FactorList({ factors, className }: FactorListProps) {
  return (
    <div className={cn("space-y-2", className)}>
      {factors.map((factor, idx) => {
        const config = impactConfig[factor.impact];
        return (
          <div 
            key={idx}
            className={cn(
              "flex items-center gap-3 p-3 rounded-lg border",
              config.bgClass,
              config.borderClass
            )}
          >
            <div 
              className={cn(
                "flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center bg-background",
                config.iconClass
              )}
            >
              {config.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground">
                {factor.label}
              </p>
              <p className="text-xs text-muted-foreground">
                {factor.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
