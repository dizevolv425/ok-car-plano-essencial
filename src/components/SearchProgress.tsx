import { useState, useEffect, useCallback } from "react";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Check, Loader2, Circle, AlertCircle, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchProgressProps {
  isSearching: boolean;
  isComplete?: boolean;
}

interface PlatformStatus {
  name: string;
  displayName: string;
  status: 'pending' | 'searching' | 'completed' | 'error';
}

const initialPlatforms: PlatformStatus[] = [
  { name: 'icarros', displayName: 'iCarros', status: 'pending' },
  { name: 'webmotors', displayName: 'Webmotors', status: 'pending' },
  { name: 'olx', displayName: 'OLX', status: 'pending' },
  { name: 'mercadolivre', displayName: 'Mercado Livre', status: 'pending' },
  { name: 'kavak', displayName: 'Kavak', status: 'pending' },
  { name: 'seminovos', displayName: 'Seminovos', status: 'pending' },
];

const progressStages = [
  { min: 0, max: 5, message: "Iniciando busca..." },
  { min: 5, max: 10, message: "Preparando filtros..." },
  { min: 10, max: 22, message: "Consultando iCarros...", platform: 'icarros' },
  { min: 22, max: 35, message: "Consultando Webmotors...", platform: 'webmotors' },
  { min: 35, max: 48, message: "Consultando OLX...", platform: 'olx' },
  { min: 48, max: 60, message: "Consultando Mercado Livre...", platform: 'mercadolivre' },
  { min: 60, max: 72, message: "Consultando Kavak...", platform: 'kavak' },
  { min: 72, max: 85, message: "Consultando Seminovos...", platform: 'seminovos' },
  { min: 85, max: 92, message: "Analisando anúncios..." },
  { min: 92, max: 100, message: "Finalizando..." },
];

const tips = [
  "Nossa IA analisa cada anúncio para identificar riscos e oportunidades.",
  "Comparamos preços com a média do mercado para você.",
  "Verificamos sinais de alerta em descrições e fotos.",
  "Quanto mais detalhes no filtro, mais precisos os resultados.",
];

export function SearchProgress({ isSearching, isComplete }: SearchProgressProps) {
  const [progress, setProgress] = useState(0);
  const [platforms, setPlatforms] = useState<PlatformStatus[]>(initialPlatforms);
  const [currentMessage, setCurrentMessage] = useState("Iniciando busca...");
  const [tipIndex, setTipIndex] = useState(0);

  const updatePlatformStatuses = useCallback((currentProgress: number) => {
    setPlatforms(prev => prev.map(platform => {
      const stage = progressStages.find(s => s.platform === platform.name);
      if (!stage) return platform;

      if (currentProgress >= stage.max) {
        return { ...platform, status: 'completed' };
      } else if (currentProgress >= stage.min) {
        return { ...platform, status: 'searching' };
      }
      return platform;
    }));
  }, []);

  const getCurrentMessage = useCallback((currentProgress: number) => {
    const stage = progressStages.find(s => currentProgress >= s.min && currentProgress < s.max);
    return stage?.message || "Finalizando...";
  }, []);

  // Handle completion animation
  useEffect(() => {
    if (isComplete) {
      // Animate to 100% smoothly
      const completeInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(completeInterval);
            return 100;
          }
          return Math.min(prev + 5, 100);
        });
      }, 50);
      
      setCurrentMessage("Busca concluída!");
      
      // Mark all platforms as completed
      setPlatforms(prev => prev.map(p => ({ ...p, status: 'completed' })));
      
      return () => clearInterval(completeInterval);
    }
  }, [isComplete]);

  useEffect(() => {
    if (!isSearching) {
      setProgress(0);
      setPlatforms(initialPlatforms);
      setCurrentMessage("Iniciando busca...");
      return;
    }

    // Smooth progress up to 85% over ~30 seconds (typical search time)
    const totalDuration = 30000; // 30s
    const maxSimulatedProgress = 85;
    const updateInterval = 500; // Update every 500ms
    const incrementPerStep = maxSimulatedProgress / (totalDuration / updateInterval);

    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= maxSimulatedProgress) return prev;
        const newProgress = Math.min(prev + incrementPerStep, maxSimulatedProgress);
        
        setCurrentMessage(getCurrentMessage(newProgress));
        updatePlatformStatuses(newProgress);
        
        return newProgress;
      });
    }, updateInterval);

    return () => clearInterval(interval);
  }, [isSearching, getCurrentMessage, updatePlatformStatuses]);

  // Rotate tips
  useEffect(() => {
    if (!isSearching) return;
    
    const tipInterval = setInterval(() => {
      setTipIndex(prev => (prev + 1) % tips.length);
    }, 4000);

    return () => clearInterval(tipInterval);
  }, [isSearching]);

  const getStatusIcon = (status: PlatformStatus['status']) => {
    switch (status) {
      case 'completed':
        return <Check className="w-4 h-4 text-accent" />;
      case 'searching':
        return <Loader2 className="w-4 h-4 text-primary animate-spin" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-destructive" />;
      default:
        return <Circle className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getStatusText = (status: PlatformStatus['status']) => {
    switch (status) {
      case 'completed':
        return 'Concluído';
      case 'searching':
        return 'Buscando...';
      case 'error':
        return 'Erro';
      default:
        return 'Aguardando';
    }
  };

  return (
    <Card className="p-8">
      <CardContent className="p-0 space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-accent/20 animate-ping" />
            <div className="relative p-3 rounded-full bg-accent/10">
              <Search className="w-6 h-6 text-accent animate-pulse" />
            </div>
          </div>
          <h3 className="text-xl font-semibold">Buscando veículos...</h3>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">{currentMessage}</span>
            <span className="text-sm font-medium">{Math.round(progress)}%</span>
          </div>
          <Progress 
            value={progress} 
            className="h-3 bg-muted"
          />
        </div>

        {/* Platform List */}
        <div className="bg-muted/50 rounded-lg p-4 space-y-2">
          {platforms.map((platform) => (
            <div 
              key={platform.name}
              className={cn(
                "flex items-center justify-between py-2 px-3 rounded-md transition-colors",
                platform.status === 'searching' && "bg-primary/10",
                platform.status === 'completed' && "bg-accent/10"
              )}
            >
              <div className="flex items-center gap-3">
                {getStatusIcon(platform.status)}
                <span className={cn(
                  "font-medium",
                  platform.status === 'pending' && "text-muted-foreground"
                )}>
                  {platform.displayName}
                </span>
              </div>
              <span className={cn(
                "text-sm",
                platform.status === 'completed' && "text-accent",
                platform.status === 'searching' && "text-primary",
                platform.status === 'error' && "text-destructive",
                platform.status === 'pending' && "text-muted-foreground"
              )}>
                {getStatusText(platform.status)}
              </span>
            </div>
          ))}
        </div>

        {/* Tips */}
        <div className="flex items-start gap-3 p-4 bg-primary/5 rounded-lg border border-primary/10">
          <Lightbulb className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-muted-foreground animate-fade-in" key={tipIndex}>
            <span className="font-medium text-foreground">Dica:</span> {tips[tipIndex]}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
