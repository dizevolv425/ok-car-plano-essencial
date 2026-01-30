import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface SectionHeaderProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  badge?: { 
    label: string; 
    variant: "success" | "warning" | "danger" | "info";
  };
  className?: string;
}

const badgeVariantStyles = {
  success: "bg-success/10 text-success border-success/20",
  warning: "bg-warning/10 text-warning-foreground border-warning/30",
  danger: "bg-destructive/10 text-destructive border-destructive/20",
  info: "bg-primary/10 text-primary border-primary/20",
};

export function SectionHeader({ icon, title, subtitle, badge, className }: SectionHeaderProps) {
  return (
    <div 
      className={cn(
        "flex items-start gap-4 p-6 rounded-t-lg bg-gradient-to-r from-muted/80 to-transparent border-b border-border/50",
        className
      )}
    >
      <div className="flex-shrink-0 p-3 rounded-xl bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="text-xl font-bold tracking-tight text-foreground">
            {title}
          </h3>
          {badge && (
            <span 
              className={cn(
                "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border",
                badgeVariantStyles[badge.variant]
              )}
            >
              {badge.label}
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
