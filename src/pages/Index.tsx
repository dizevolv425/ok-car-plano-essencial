import { Link } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RiskGauge } from "@/components/RiskGauge";
import { StatusBadge } from "@/components/StatusBadge";
import okcarLogo from "@/assets/okcar-logo.png";
import {
  Search,
  ClipboardList,
  Car,
  ShieldCheck,
  Brain,
  TrendingUp,
  ArrowRight,
  CheckCircle,
} from "lucide-react";

const features = [
  {
    icon: Search,
    title: "Buscar Veículos",
    description:
      "Encontre anúncios em múltiplas plataformas com análise automática de confiabilidade.",
    href: "/buscar",
    color: "bg-primary/20 text-primary",
  },
  {
    icon: ClipboardList,
    title: "Comparar Veículos",
    description:
      "Compare até 3 veículos lado a lado com métricas inteligentes e recomendação clara.",
    href: "/comparar",
    color: "bg-accent/20 text-accent",
  },
  {
    icon: Car,
    title: "Consultar Placa",
    description:
      "Verifique o histórico completo do veículo antes de fechar negócio.",
    href: "/consulta-placa",
    color: "bg-warning/20 text-warning",
  },
];

const benefits = [
  {
    icon: ShieldCheck,
    title: "Proteção Contra Golpes",
    description:
      "Nossa IA identifica anúncios suspeitos, inconsistências de preço e sinais de fraude.",
  },
  {
    icon: Brain,
    title: "Análise Inteligente",
    description:
      "Avaliamos cada anúncio com base em dezenas de critérios para gerar um score de confiança.",
  },
  {
    icon: TrendingUp,
    title: "Decisão Informada",
    description:
      "Relatórios claros e objetivos para você tomar a melhor decisão de compra.",
  },
];

export default function Index() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden gradient-dark py-20 lg:py-28">
          <div className="container">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-8">
                <div className="inline-flex">
                  <StatusBadge variant="success" showIcon={false}>
                    ✨ Consultoria Automotiva com IA
                  </StatusBadge>
                </div>

                <h1 className="text-balance">
                  Compre seu carro usado com{" "}
                  <span className="text-accent">confiança total</span>
                </h1>

                <p className="text-xl text-muted-foreground max-w-lg">
                  A OK Car analisa anúncios, compara veículos e verifica
                  históricos para você tomar a melhor decisão — sem surpresas
                  desagradáveis.
                </p>

                <div className="flex flex-wrap gap-4">
                  <Button size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground" asChild>
                    <Link to="/buscar">
                      Começar Análise Gratuita
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" className="border-border hover:bg-muted" asChild>
                    <Link to="/assinatura">Ver Planos</Link>
                  </Button>
                </div>

                <div className="flex items-center gap-6 pt-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="w-4 h-4 text-accent" />
                    Sem cartão de crédito
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckCircle className="w-4 h-4 text-accent" />
                    Resultados em segundos
                  </div>
                </div>
              </div>

              {/* Demo card */}
              <div className="relative lg:pl-8">
                <Card className="shadow-card max-w-md mx-auto bg-card border-border">
                  <CardContent className="p-6 space-y-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Exemplo de análise</p>
                        <h3 className="text-lg font-semibold text-foreground">Honda Civic 2020</h3>
                        <p className="text-2xl font-bold text-accent">R$ 98.000</p>
                      </div>
                      <RiskGauge score={8.2} size="sm" />
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        <StatusBadge variant="success">Preço justo</StatusBadge>
                        <StatusBadge variant="success">Único dono</StatusBadge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <StatusBadge variant="warning">Km acima da média</StatusBadge>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-border">
                      <p className="text-sm text-muted-foreground">
                        <strong className="text-foreground">Recomendação:</strong> Veículo com bom
                        custo-benefício. Verifique documentação e histórico de manutenção.
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Decorative elements */}
                <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-muted/20">
          <div className="container">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-foreground">Tudo que você precisa para uma compra segura</h2>
              <p className="text-muted-foreground mt-4">
                Ferramentas inteligentes que funcionam a seu favor
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card
                    key={feature.href}
                    className="group hover:shadow-card transition-all duration-300 bg-card border-border hover:border-accent/30"
                  >
                    <CardContent className="p-6 space-y-4">
                      <div
                        className={`w-12 h-12 rounded-lg flex items-center justify-center ${feature.color}`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <h3 className="text-xl font-semibold text-foreground">{feature.title}</h3>
                      <p className="text-muted-foreground">{feature.description}</p>
                      <Button variant="link" className="p-0 h-auto text-accent hover:text-accent/80" asChild>
                        <Link to={feature.href}>
                          Acessar
                          <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-20 bg-background">
          <div className="container">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <h2 className="text-foreground">Por que confiar na OK Car?</h2>
                <p className="text-lg text-muted-foreground">
                  Combinamos inteligência artificial com dados de mercado para
                  oferecer análises precisas e imparciais sobre qualquer veículo.
                </p>

                <div className="space-y-6 pt-4">
                  {benefits.map((benefit) => {
                    const Icon = benefit.icon;
                    return (
                      <div key={benefit.title} className="flex gap-4">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center">
                          <Icon className="w-5 h-5 text-accent" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground">{benefit.title}</h4>
                          <p className="text-sm text-muted-foreground">
                            {benefit.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="relative">
                <div className="grid grid-cols-2 gap-6">
                  <Card className="shadow-card bg-card border-border">
                    <CardContent className="p-6 text-center">
                      <p className="text-4xl font-bold text-accent">50k+</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Anúncios analisados
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="shadow-card bg-card border-border">
                    <CardContent className="p-6 text-center">
                      <p className="text-4xl font-bold text-accent">98%</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Precisão nas análises
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="shadow-card bg-card border-border">
                    <CardContent className="p-6 text-center">
                      <p className="text-4xl font-bold text-accent">24/7</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Monitoramento ativo
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="shadow-card bg-card border-border">
                    <CardContent className="p-6 text-center">
                      <p className="text-4xl font-bold text-accent">5 seg</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Tempo médio de resposta
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 gradient-navy">
          <div className="container text-center">
            <div className="max-w-2xl mx-auto space-y-6">
              <h2 className="text-white">Pronto para comprar com segurança?</h2>
              <p className="text-white/80 text-lg">
                Comece agora sua análise gratuita e descubra se aquele carro é
                realmente um bom negócio.
              </p>
              <div className="flex flex-wrap justify-center gap-4 pt-4">
                <Button size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground" asChild>
                  <Link to="/buscar">
                    Começar Análise
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
