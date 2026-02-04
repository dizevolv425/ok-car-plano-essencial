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
  type: "info" | "warning" | "tip";
}

export interface ChatResponse {
  response: string;
  suggestions?: AISuggestion[];
}

export function generateInitialSuggestions(vehicles: VehicleData[]): AISuggestion[] {
  if (vehicles.length === 0) {
    return [
      {
        title: "Como começar?",
        description: "Me ajude a buscar um SUV econômico",
        type: "tip",
      },
      {
        title: "Dicas de busca",
        description: "Quais são as marcas mais confiáveis?",
        type: "info",
      },
    ];
  }

  // Generate contextual suggestions based on results
  const suggestions: AISuggestion[] = [];

  // Price analysis
  const prices = vehicles.map(v => v.price);
  const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;

  suggestions.push({
    title: "Análise de Preço",
    description: `O preço médio é de R$ ${avgPrice.toLocaleString('pt-BR')}. Há opções mais baratas?`,
    type: "info",
  });

  // Best deal (highest score)
  const bestCar = vehicles.reduce((prev, current) => (prev.score > current.score ? prev : current), vehicles[0]);
  suggestions.push({
    title: "Melhor Custo-Benefício",
    description: `Por que o ${bestCar.model} tem o melhor score (${bestCar.score})?`,
    type: "tip",
  });

  // Warnings
  const riskyCar = vehicles.find(v => v.score < 5);
  if (riskyCar) {
    suggestions.push({
      title: "Alerta de Risco",
      description: `Quais cuidados devo ter com o ${riskyCar.model} (Score ${riskyCar.score})?`,
      type: "warning",
    });
  }

  return suggestions;
}

export async function sendChatMessage(
  message: string,
  vehicles: VehicleData[],
  history: ChatMessage[]
): Promise<ChatResponse> {
  // Simulate AI delay
  await new Promise(resolve => setTimeout(resolve, 1500));

  const lowerMsg = message.toLowerCase();
  let response = "";
  const suggestions: AISuggestion[] = [];

  // Simple rule-based logic for demo purposes

  if (vehicles.length === 0) {
    return {
      response: "Ainda não encontrei veículos. Use os filtros à esquerda ou me diga o que procura para eu preencher automaticamente.",
      suggestions: [
        {
          title: "Busca Automática",
          description: "Procure por Honda Civic até 80 mil",
          type: "tip"
        }
      ]
    };
  }

  if (lowerMsg.includes("preço") || lowerMsg.includes("barato") || lowerMsg.includes("caro")) {
    const sortedByPrice = [...vehicles].sort((a, b) => a.price - b.price);
    const cheapest = sortedByPrice[0];
    const expensive = sortedByPrice[vehicles.length - 1];

    response = `Com base nos ${vehicles.length} veículos encontrados:\n\n` +
      `💰 **Mais barato**: ${cheapest.brand} ${cheapest.model} por R$ ${cheapest.price.toLocaleString('pt-BR')}\n` +
      `💎 **Mais caro**: ${expensive.brand} ${expensive.model} por R$ ${expensive.price.toLocaleString('pt-BR')}\n\n` +
      `Recomendo analisar o custo-benefício, não apenas o menor preço.`;

    suggestions.push({
      title: "Ver o mais barato",
      description: `Analise o ${cheapest.model} em detalhes`,
      type: "tip"
    });
  } else if (lowerMsg.includes("melhor") || lowerMsg.includes("recomenda") || lowerMsg.includes("score")) {
    const best = vehicles.reduce((prev, current) => (prev.score > current.score ? prev : current), vehicles[0]);

    response = `🏆 **Minha recomendação principal** é o **${best.brand} ${best.model}** (${best.year}).\n\n` +
      `Ele possui um Score de **${best.score}/10**, indicando alta confiabilidade e bom estado de conservação.\n` +
      `O preço está ${best.price < 85000 ? "abaixo" : "dentro"} da média de mercado.`;

    suggestions.push({
      title: "Detalhes do Melhor",
      description: `Por que o ${best.model} é a melhor escolha?`,
      type: "info"
    });
  } else if (lowerMsg.includes("risco") || lowerMsg.includes("problema") || lowerMsg.includes("cuidado")) {
    const risky = vehicles.filter(v => v.score < 6);

    if (risky.length > 0) {
      response = `⚠️ Identifiquei **${risky.length} veículos com risco moderado/alto**.\n\n` +
        `O **${risky[0].brand} ${risky[0].model}** tem score baixo (${risky[0].score}) devido a fatores como quilometragem alta ou preço muito abaixo da tabela (possível golpe).\n\n` +
        `Recomendo cautela e Laudo Cautelar.`;
    } else {
      response = "✅ Todos os veículos listados possuem score de segurança aceitável. Não detectei riscos graves nestes resultados.";
    }
  } else {
    response = "Entendi. Estou analisando os dados desses veículos em tempo real. " +
      "Posso comparar preços, verificar riscos ou sugerir a melhor compra baseada no seu perfil. O que prefere?";

    suggestions.push({
      title: "Comparar Opções",
      description: "Compare os 3 melhores veículos",
      type: "tip"
    });
  }

  return { response, suggestions };
}
