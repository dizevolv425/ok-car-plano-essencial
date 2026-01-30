import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="container py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg gradient-navy">
                <span className="text-xl font-bold text-white">OK</span>
              </div>
              <span className="font-display font-bold text-xl">OK Car</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Sua consultoria automotiva com inteligência artificial. Compre seu carro usado com confiança.
            </p>
          </div>

          {/* Funcionalidades */}
          <div>
            <h4 className="font-semibold mb-4">Funcionalidades</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/buscar" className="text-muted-foreground hover:text-foreground transition-colors">
                  Buscar Veículos
                </Link>
              </li>
              <li>
                <Link to="/comparar" className="text-muted-foreground hover:text-foreground transition-colors">
                  Comparar Veículos
                </Link>
              </li>
              <li>
                <Link to="/consulta-placa" className="text-muted-foreground hover:text-foreground transition-colors">
                  Consultar Placa
                </Link>
              </li>
            </ul>
          </div>

          {/* Conta */}
          <div>
            <h4 className="font-semibold mb-4">Conta</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/conta" className="text-muted-foreground hover:text-foreground transition-colors">
                  Minha Conta
                </Link>
              </li>
              <li>
                <Link to="/assinatura" className="text-muted-foreground hover:text-foreground transition-colors">
                  Planos e Preços
                </Link>
              </li>
              <li>
                <Link to="/historico" className="text-muted-foreground hover:text-foreground transition-colors">
                  Histórico de Consultas
                </Link>
              </li>
            </ul>
          </div>

          {/* Suporte */}
          <div>
            <h4 className="font-semibold mb-4">Suporte</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/ajuda" className="text-muted-foreground hover:text-foreground transition-colors">
                  Central de Ajuda
                </Link>
              </li>
              <li>
                <Link to="/termos" className="text-muted-foreground hover:text-foreground transition-colors">
                  Termos de Uso
                </Link>
              </li>
              <li>
                <Link to="/privacidade" className="text-muted-foreground hover:text-foreground transition-colors">
                  Privacidade
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} OK Car. Todos os direitos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
