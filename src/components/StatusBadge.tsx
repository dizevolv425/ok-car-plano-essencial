import { cn } from "@/lib/utils";
import { AlertTriangle, CheckCircle, XCircle, Info } from "lucide-react";

type BadgeVariant = "success" | "warning" | "danger" | "info";

interface StatusBadgeProps {
  variant: BadgeVariant;
  children: React.ReactNode;
  showIcon?: boolean;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  success: "bg-success/10 text-success border-success/20",
  warning: "bg-warning/10 text-warning-foreground border-warning/30",
  danger: "bg-destructive/10 text-destructive border-destructive/20",
  info: "bg-primary/10 text-primary border-primary/20",
};

const variantIcons: Record<BadgeVariant, React.ReactNode> = {
  success: <CheckCircle className="w-3.5 h-3.5" />,
  warning: <AlertTriangle className="w-3.5 h-3.5" />,
  danger: <XCircle className="w-3.5 h-3.5" />,
  info: <Info className="w-3.5 h-3.5" />,
};

export function StatusBadge({ variant, children, showIcon = true, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border",
        variantStyles[variant],
        className
      )}
    >
      {showIcon && variantIcons[variant]}
      {children}
    </span>
  );
}
