import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface CostItemProps {
  label: string;
  value: string;
  badge?: string;
  badgeVariant?: "required" | "estimated" | "reserve";
}

interface CostSummaryProps {
  totalRange: string;
  comparisonLabel: "Baixo" | "Médio" | "Alto";
  items: CostItemProps[];
  segmentComparison?: {
    thisModel: string;
    segmentAverage: string;
  };
  className?: string;
}

const comparisonConfig = {
  Baixo: { 
    icon: <TrendingDown className="w-4 h-4" />,
    class: "text-success bg-success/10 border-success/20",
  },
  Médio: { 
    icon: <Minus className="w-4 h-4" />,
    class: "text-warning-foreground bg-warning/10 border-warning/20",
  },
  Alto: { 
    icon: <TrendingUp className="w-4 h-4" />,
    class: "text-destructive bg-destructive/10 border-destructive/20",
  },
};

const badgeStyles = {
  required: "bg-primary/10 text-primary border-primary/20",
  estimated: "bg-muted text-muted-foreground border-border",
  reserve: "bg-warning/10 text-warning-foreground border-warning/20",
};

export function CostSummary({ 
  totalRange, 
  comparisonLabel, 
  items, 
  segmentComparison,
  className 
}: CostSummaryProps) {
  const comparison = comparisonConfig[comparisonLabel];

  return (
    <div className={cn("space-y-4", className)}>
      {/* Total Summary Card */}
      <div className="rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/20 p-6">
        <div className="text-center">
          <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
            Custo Anual Estimado
          </p>
          <p className="text-3xl font-bold text-foreground mb-3">
            {totalRange}
          </p>
          <span 
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border",
              comparison.class
            )}
          >
            {comparison.icon}
            {comparisonLabel} para o segmento
          </span>
        </div>
      </div>

      {/* Detail Items */}
      <div className="rounded-lg border bg-card overflow-hidden">
        <div className="px-4 py-3 bg-muted/50 border-b">
          <h4 className="text-sm font-semibold text-foreground">Detalhamento</h4>
        </div>
        <div className="divide-y divide-border">
          {items.map((item, idx) => (
            <div key={idx} className="px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm text-foreground">{item.label}</span>
                {item.badge && (
                  <span 
                    className={cn(
                      "text-[10px] px-2 py-0.5 rounded-full border font-medium",
                      badgeStyles[item.badgeVariant || "estimated"]
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-sm font-semibold text-foreground">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Segment Comparison */}
      {segmentComparison && (
        <div className="rounded-lg border bg-card p-4">
          <h4 className="text-sm font-semibold text-foreground mb-4">
            Comparativo com Segmento
          </h4>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">Este modelo</span>
                <span className="font-medium text-foreground">
                  {segmentComparison.thisModel}
                </span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: "65%" }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-muted-foreground">Média do segmento</span>
                <span className="font-medium text-foreground">
                  {segmentComparison.segmentAverage}
                </span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-muted-foreground/30 rounded-full transition-all"
                  style={{ width: "55%" }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
