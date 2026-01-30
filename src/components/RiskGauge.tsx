import { cn } from "@/lib/utils";

interface RiskGaugeProps {
  score: number; // 0-10 scale
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: "w-24 h-12",
  md: "w-40 h-20",
  lg: "w-56 h-28",
};

const labelSizes = {
  sm: "text-lg",
  md: "text-2xl",
  lg: "text-4xl",
};

const getRiskLevel = (score: number) => {
  if (score >= 7) return { label: "Baixo Risco", color: "text-success" };
  if (score >= 4) return { label: "Atenção", color: "text-warning" };
  return { label: "Alto Risco", color: "text-destructive" };
};

const getGaugeColor = (score: number) => {
  if (score >= 7) return "hsl(var(--success))";
  if (score >= 4) return "hsl(var(--warning))";
  return "hsl(var(--destructive))";
};

export function RiskGauge({ score, size = "md", showLabel = true, className }: RiskGaugeProps) {
  // Clamp score between 0 and 10
  const clampedScore = Math.max(0, Math.min(10, score));
  
  // Convert score to angle (0-180 degrees for semicircle)
  const angle = (clampedScore / 10) * 180;
  const riskInfo = getRiskLevel(clampedScore);
  const gaugeColor = getGaugeColor(clampedScore);

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <div className={cn("relative", sizeClasses[size])}>
        {/* Background arc */}
        <svg viewBox="0 0 100 50" className="w-full h-full">
          {/* Background track */}
          <path
            d="M 5 50 A 45 45 0 0 1 95 50"
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Colored arc */}
          <path
            d="M 5 50 A 45 45 0 0 1 95 50"
            fill="none"
            stroke={gaugeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${(angle / 180) * 141.37}, 141.37`}
            className="transition-all duration-700 ease-out"
          />
          {/* Needle */}
          <g
            style={{
              transform: `rotate(${angle - 90}deg)`,
              transformOrigin: "50px 50px",
            }}
            className="transition-transform duration-700 ease-out"
          >
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="12"
              stroke="hsl(var(--foreground))"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="50" cy="50" r="4" fill="hsl(var(--foreground))" />
          </g>
        </svg>
        
        {/* Score display */}
        <div className="absolute inset-0 flex items-end justify-center pb-1">
          <span className={cn("font-bold", labelSizes[size], riskInfo.color)}>
            {clampedScore.toFixed(1)}
          </span>
        </div>
      </div>
      
      {showLabel && (
        <span className={cn("text-sm font-medium", riskInfo.color)}>
          {riskInfo.label}
        </span>
      )}
    </div>
  );
}
