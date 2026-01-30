import { supabase } from "@/integrations/supabase/client";
import { VehicleData } from "@/components/VehicleCard";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface AISuggestion {
  title: string;
  description: string;
  type: "warning" | "info" | "tip";
}

export interface ChatResponse {
  response: string;
  suggestions: AISuggestion[];
}

export async function sendChatMessage(
  message: string,
  vehicles: VehicleData[],
  conversationHistory: ChatMessage[]
): Promise<ChatResponse> {
  const { data, error } = await supabase.functions.invoke("vehicle-ai-chat", {
    body: {
      message,
      vehicles,
      conversationHistory: conversationHistory.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
    },
  });

  if (error) {
    throw new Error(error.message || "Failed to get AI response");
  }

  return {
    response: data.response,
    suggestions: data.suggestions || [],
  };
}

export function generateInitialSuggestions(vehicles: VehicleData[]): AISuggestion[] {
  if (!vehicles.length) {
    return [
      {
        title: "Bem-vindo ao AutoConsultor",
        description: "Faça uma busca para receber análises personalizadas dos veículos.",
        type: "info",
      },
    ];
  }

  const suggestions: AISuggestion[] = [];

  // Brand-specific suggestions
  const brands = [...new Set(vehicles.map((v) => v.brand))];
  if (brands.length > 0) {
    suggestions.push({
      title: `Problemas do ${brands[0]}`,
      description: `Quais são os problemas mais comuns do ${brands[0]}?`,
      type: "tip",
    });
  }

  // Cost suggestions
  if (vehicles.length > 0) {
    suggestions.push({
      title: "Custo de manutenção",
      description: "Quanto custa a manutenção anual desses veículos?",
      type: "info",
    });
  }

  // Insurance suggestion
  suggestions.push({
    title: "Seguro estimado",
    description: "Qual o custo médio de seguro para esses modelos?",
    type: "info",
  });

  // Alert suggestions based on score
  const riskyVehicles = vehicles.filter((v) => v.score < 6);
  if (riskyVehicles.length > 0) {
    suggestions.push({
      title: "Anúncios suspeitos",
      description: `${riskyVehicles.length} anúncio(s) tem score baixo. Posso explicar os riscos?`,
      type: "warning",
    });
  }

  return suggestions.slice(0, 4);
}
