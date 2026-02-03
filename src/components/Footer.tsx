import { Link } from "react-router-dom";
import okcarLogo from "@/assets/okcar-logo.png";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/50">
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img 
                src={okcarLogo} 
                alt="OK Car" 
                className="h-10 w-auto object-contain"
              />
              <span className="font-display font-bold text-xl text-foreground">OK Car</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Sua consultoria automotiva com inteligência artificial. Compre seu carro usado com confiança.
            </p>
          </div>

          {/* Funcionalidades */}
          <div>
            <h4 className="font-semibold mb-4 text-foreground">Funcionalidades</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/buscar" className="text-muted-foreground hover:text-accent transition-colors">
                  Buscar Veículos
                </Link>
              </li>
              <li>
                <Link to="/comparar" className="text-muted-foreground hover:text-accent transition-colors">
                  Comparar Veículos
                </Link>
              </li>
              <li>
                <Link to="/consulta-placa" className="text-muted-foreground hover:text-accent transition-colors">
                  Consultar Placa
                </Link>
              </li>
            </ul>
          </div>

          {/* Conta */}
          <div>
            <h4 className="font-semibold mb-4 text-foreground">Conta</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/conta" className="text-muted-foreground hover:text-accent transition-colors">
                  Minha Conta
                </Link>
              </li>
              <li>
                <Link to="/assinatura" className="text-muted-foreground hover:text-accent transition-colors">
                  Planos e Preços
                </Link>
              </li>
              <li>
                <Link to="/historico" className="text-muted-foreground hover:text-accent transition-colors">
                  Histórico de Consultas
                </Link>
              </li>
            </ul>
          </div>

          {/* Suporte */}
          <div>
            <h4 className="font-semibold mb-4 text-foreground">Suporte</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/ajuda" className="text-muted-foreground hover:text-accent transition-colors">
                  Central de Ajuda
                </Link>
              </li>
              <li>
                <Link to="/termos" className="text-muted-foreground hover:text-accent transition-colors">
                  Termos de Uso
                </Link>
              </li>
              <li>
                <Link to="/privacidade" className="text-muted-foreground hover:text-accent transition-colors">
                  Privacidade
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} OK Car. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
