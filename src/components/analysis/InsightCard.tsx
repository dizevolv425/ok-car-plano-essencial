import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle, Info, XCircle } from "lucide-react";

type InsightLevel = "critical" | "warning" | "success" | "info";

interface InsightCardProps {
  level: InsightLevel;
  title: string;
  description: string;
  details?: string;
  metric?: { 
    label: string; 
    value: string;
  };
  className?: string;
}

const levelConfig: Record<InsightLevel, { 
  borderClass: string;
  bgClass: string;
  iconClass: string;
  labelClass: string;
  label: string;
  icon: React.ReactNode;
}> = {
  critical: {
    borderClass: "border-l-4 border-l-destructive",
    bgClass: "bg-destructive/5",
    iconClass: "text-destructive",
    labelClass: "text-destructive bg-destructive/10",
    label: "CRÍTICO",
    icon: <XCircle className="w-5 h-5" />,
  },
  warning: {
    borderClass: "border-l-4 border-l-warning",
    bgClass: "bg-warning/5",
    iconClass: "text-warning-foreground",
    labelClass: "text-warning-foreground bg-warning/10",
    label: "ATENÇÃO",
    icon: <AlertTriangle className="w-5 h-5" />,
  },
  success: {
    borderClass: "border-l-4 border-l-success",
    bgClass: "bg-success/5",
    iconClass: "text-success",
    labelClass: "text-success bg-success/10",
    label: "POSITIVO",
    icon: <CheckCircle className="w-5 h-5" />,
  },
  info: {
    borderClass: "border-l-4 border-l-primary",
    bgClass: "bg-primary/5",
    iconClass: "text-primary",
    labelClass: "text-primary bg-primary/10",
    label: "INFO",
    icon: <Info className="w-5 h-5" />,
  },
};

export function InsightCard({ level, title, description, details, metric, className }: InsightCardProps) {
  const config = levelConfig[level];

  return (
    <div 
      className={cn(
        "rounded-lg border bg-card shadow-sm overflow-hidden transition-all hover:shadow-md",
        config.borderClass,
        className
      )}
    >
      <div className={cn("p-4", config.bgClass)}>
        <div className="flex items-start gap-3">
          <div className={cn("flex-shrink-0 mt-0.5", config.iconClass)}>
            {config.icon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span 
                className={cn(
                  "text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded",
                  config.labelClass
                )}
              >
                {config.label}
              </span>
            </div>
            <h4 className="font-semibold text-foreground text-sm leading-tight">
              {title}
            </h4>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
              {description}
            </p>
            {details && (
              <p className="text-xs text-muted-foreground/80 mt-2 italic">
                {details}
              </p>
            )}
          </div>
        </div>
        
        {metric && (
          <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between">
            <span className="text-xs text-muted-foreground uppercase tracking-wide">
              {metric.label}
            </span>
            <span className="text-sm font-bold text-foreground">
              {metric.value}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
