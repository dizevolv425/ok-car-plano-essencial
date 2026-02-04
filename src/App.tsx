import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import SearchVehicles from "./pages/SearchVehicles";
import CompareVehicles from "./pages/CompareVehicles";
import PlateSearch from "./pages/PlateSearch";
import VehicleAnalysis from "./pages/VehicleAnalysis";
import NotFound from "./pages/NotFound";
import { AICommandBar, useCommandBar } from "@/components/AICommandBar";

const queryClient = new QueryClient();

// Wrapper to use hook inside Router context
const GlobalAICommandBar = () => {
  const { isOpen, close } = useCommandBar();
  return <AICommandBar isOpen={isOpen} onClose={close} />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <GlobalAICommandBar />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/buscar" element={<SearchVehicles />} />
          <Route path="/comparar" element={<CompareVehicles />} />
          <Route path="/consulta-placa" element={<PlateSearch />} />
          <Route path="/analise/:vehicleId" element={<VehicleAnalysis />} />
          <Route path="/conta" element={<NotFound />} />
          <Route path="/assinatura" element={<NotFound />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
