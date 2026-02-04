import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RiskGauge } from "@/components/RiskGauge";
import { StatusBadge } from "@/components/StatusBadge";
import { AISearchHero } from "@/components/AISearchHero";
import { FadeInUp, ScaleIn, MotionCard, staggerContainer, fadeInUp } from "@/components/animations";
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
        {/* Hero Section - Completely Redesigned */}
        <section className="relative overflow-hidden hero-bg-animated min-h-[90vh] flex items-center">
          {/* AI Radial glow at top */}
          <div className="absolute inset-0 hero-radial-glow pointer-events-none" />

          {/* Futuristic grid background */}
          <div className="absolute inset-0 hero-grid pointer-events-none" />

          {/* Scan line effect */}
          <div className="scan-line pointer-events-none" />

          {/* Animated orbs - AI purple/pink theme */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <motion.div
              className="absolute top-20 left-10 w-72 h-72 bg-purple-500/15 rounded-full blur-3xl"
              animate={{
                y: [0, -15, 0],
                scale: [1, 1.05, 1]
              }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            />
            <motion.div
              className="absolute bottom-20 right-10 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl"
              animate={{
                y: [0, 15, 0],
                scale: [1, 1.1, 1]
              }}
              transition={{
                duration: 8,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 1
              }}
            />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-purple-600/5 rounded-full blur-3xl" />
          </div>

          <div className="container relative z-10 py-12">
            <motion.div
              className="flex flex-col items-center text-center max-w-5xl mx-auto"
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
            >

              {/* Badge */}
              <motion.div className="mb-6" variants={fadeInUp}>
                <StatusBadge variant="success" showIcon={false}>
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-accent rounded-full animate-pulse" />
                    Consultoria Automotiva com Inteligência Artificial
                  </span>
                </StatusBadge>
              </motion.div>

              {/* Logo grande com shine effect */}
              <motion.div
                className="logo-shine mb-8"
                variants={fadeInUp}
                whileHover={{ scale: 1.05, transition: { duration: 0.3 } }}
              >
                <img
                  src={okcarLogo}
                  alt="OK Car"
                  className="h-32 md:h-40 lg:h-52 w-auto drop-shadow-2xl"
                />
              </motion.div>

              {/* Headline - AI First */}
              <motion.h1
                className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight mb-6"
                variants={fadeInUp}
              >
                Encontre o carro ideal com
                <span className="block gradient-ai-text mt-2">inteligência artificial</span>
              </motion.h1>

              {/* Subheadline */}
              <motion.p
                className="text-xl md:text-2xl text-muted-foreground max-w-2xl mb-10 leading-relaxed"
                variants={fadeInUp}
              >
                Descreva o carro que você procura e nossa IA encontra as melhores opções.
                <span className="text-foreground font-medium"> Simples assim.</span>
              </motion.p>

              {/* AI Search Hero - Main CTA */}
              <motion.div
                className="w-full mb-12"
                variants={fadeInUp}
              >
                <AISearchHero />
              </motion.div>

              {/* Trust indicators */}
              <motion.div
                className="flex flex-wrap items-center justify-center gap-6 mb-16 text-sm text-muted-foreground"
                variants={fadeInUp}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-purple-400" />
                  <span>IA treinada em +50K anúncios</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-purple-400" />
                  <span>Análise em segundos</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-purple-400" />
                  <span>100% gratuito para começar</span>
                </div>
              </motion.div>

              {/* Stats Row */}
              <motion.div
                className="grid grid-cols-2 md:grid-cols-4 gap-8 w-full max-w-3xl mb-16"
                variants={fadeInUp}
              >
                <motion.div
                  className="text-center"
                  whileHover={{ scale: 1.1, transition: { duration: 0.2 } }}
                >
                  <p className="stat-number text-4xl md:text-5xl font-bold">50K+</p>
                  <p className="text-sm text-muted-foreground mt-1">Anúncios analisados</p>
                </motion.div>
                <motion.div
                  className="text-center"
                  whileHover={{ scale: 1.1, transition: { duration: 0.2 } }}
                >
                  <p className="stat-number text-4xl md:text-5xl font-bold">98%</p>
                  <p className="text-sm text-muted-foreground mt-1">Precisão na análise</p>
                </motion.div>
                <motion.div
                  className="text-center"
                  whileHover={{ scale: 1.1, transition: { duration: 0.2 } }}
                >
                  <p className="stat-number text-4xl md:text-5xl font-bold">5s</p>
                  <p className="text-sm text-muted-foreground mt-1">Tempo de resposta</p>
                </motion.div>
                <motion.div
                  className="text-center"
                  whileHover={{ scale: 1.1, transition: { duration: 0.2 } }}
                >
                  <p className="stat-number text-4xl md:text-5xl font-bold">24/7</p>
                  <p className="text-sm text-muted-foreground mt-1">Disponibilidade</p>
                </motion.div>
              </motion.div>

              {/* Demo Card with glow */}
              <motion.div
                className="w-full max-w-lg"
                variants={fadeInUp}
                whileHover={{ scale: 1.02, transition: { duration: 0.3 } }}
              >
                <p className="text-sm text-muted-foreground mb-4">Exemplo de análise em tempo real</p>
                <div className="card-hero rounded-2xl p-6">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <p className="text-xs text-accent font-medium uppercase tracking-wider mb-1">Análise IA</p>
                      <h3 className="text-xl font-bold text-foreground">Honda Civic EXL 2020</h3>
                      <p className="text-3xl font-bold text-accent mt-1">R$ 98.000</p>
                    </div>
                    <RiskGauge score={8.2} size="md" />
                  </div>

                  <div className="flex flex-wrap gap-2 mb-4">
                    <StatusBadge variant="success">✓ Preço justo</StatusBadge>
                    <StatusBadge variant="success">✓ Único dono</StatusBadge>
                    <StatusBadge variant="success">✓ Documentação OK</StatusBadge>
                    <StatusBadge variant="warning">⚠ Km acima da média</StatusBadge>
                  </div>

                  <div className="pt-4 border-t border-border/50">
                    <p className="text-sm text-muted-foreground">
                      <strong className="text-foreground">Recomendação IA:</strong> Veículo com excelente custo-benefício.
                      Verificar histórico de manutenção antes de fechar negócio.
                    </p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-muted/20">
          <div className="container">
            <FadeInUp className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="text-foreground">Tudo que você precisa para uma compra segura</h2>
              <p className="text-muted-foreground mt-4">
                Ferramentas inteligentes que funcionam a seu favor
              </p>
            </FadeInUp>

            <motion.div
              className="grid md:grid-cols-3 gap-6"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
            >
              {features.map((feature, index) => {
                const Icon = feature.icon;
                return (
                  <motion.div
                    key={feature.href}
                    variants={fadeInUp}
                    whileHover={{ y: -8, transition: { duration: 0.2 } }}
                  >
                    <Card className="h-full group hover:shadow-card transition-all duration-300 bg-card border-border hover:border-accent/30">
                      <CardContent className="p-6 space-y-4">
                        <motion.div
                          className={`w-12 h-12 rounded-lg flex items-center justify-center ${feature.color}`}
                          whileHover={{ scale: 1.1, rotate: 5 }}
                        >
                          <Icon className="w-6 h-6" />
                        </motion.div>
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
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-20 bg-background">
          <div className="container">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <FadeInUp className="space-y-6">
                <h2 className="text-foreground">Por que confiar na OK Car?</h2>
                <p className="text-lg text-muted-foreground">
                  Combinamos inteligência artificial com dados de mercado para
                  oferecer análises precisas e imparciais sobre qualquer veículo.
                </p>

                <motion.div
                  className="space-y-6 pt-4"
                  variants={staggerContainer}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                >
                  {benefits.map((benefit) => {
                    const Icon = benefit.icon;
                    return (
                      <motion.div
                        key={benefit.title}
                        className="flex gap-4"
                        variants={fadeInUp}
                        whileHover={{ x: 10, transition: { duration: 0.2 } }}
                      >
                        <motion.div
                          className="flex-shrink-0 w-10 h-10 rounded-lg bg-accent/20 flex items-center justify-center"
                          whileHover={{ scale: 1.1, rotate: 5 }}
                        >
                          <Icon className="w-5 h-5 text-accent" />
                        </motion.div>
                        <div>
                          <h4 className="font-semibold text-foreground">{benefit.title}</h4>
                          <p className="text-sm text-muted-foreground">
                            {benefit.description}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </FadeInUp>

              <motion.div
                className="relative"
                initial={{ opacity: 0, x: 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
              >
                <div className="grid grid-cols-2 gap-6">
                  {[
                    { value: "50k+", label: "Anúncios analisados" },
                    { value: "98%", label: "Precisão nas análises" },
                    { value: "24/7", label: "Monitoramento ativo" },
                    { value: "5 seg", label: "Tempo médio de resposta" }
                  ].map((stat, index) => (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.1, duration: 0.4 }}
                      whileHover={{ scale: 1.05, transition: { duration: 0.2 } }}
                    >
                      <Card className="shadow-card bg-card border-border">
                        <CardContent className="p-6 text-center">
                          <p className="stat-number text-4xl font-bold">{stat.value}</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            {stat.label}
                          </p>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 gradient-navy overflow-hidden">
          <motion.div
            className="container text-center"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="max-w-2xl mx-auto space-y-6">
              <h2 className="text-white">Pronto para comprar com segurança?</h2>
              <p className="text-white/80 text-lg">
                Comece agora sua análise gratuita e descubra se aquele carro é
                realmente um bom negócio.
              </p>
              <div className="flex flex-wrap justify-center gap-4 pt-4">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Button size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground btn-glow" asChild>
                    <Link to="/buscar">
                      Começar Análise
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      <Footer />
    </div >
  );
}
