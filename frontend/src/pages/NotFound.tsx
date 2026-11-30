import { Link } from 'react-router-dom';
import { Bot, Shield, Home, Search } from 'lucide-react';

export function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <Bot className="h-16 w-16 text-primary/50 mb-6" aria-hidden="true" />
      <h1 className="text-5xl font-bold mb-2">404</h1>
      <h2 className="text-2xl font-semibold mb-4">Página não encontrada</h2>
      <p className="text-muted-foreground mb-8 max-w-md">
        A página que você procura não existe ou foi movida.
        Verifique a URL ou use a navegação abaixo.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link to="/" className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
          <Home className="h-4 w-4" />
          Início
        </Link>
        <Link to="/search" className="inline-flex items-center gap-2 px-6 py-3 border border-border rounded-lg hover:bg-muted transition-colors">
          <Search className="h-4 w-4" />
          Buscar
        </Link>
        <Link to="/categories/IA" className="inline-flex items-center gap-2 px-6 py-3 border border-border rounded-lg hover:bg-muted transition-colors">
          <Bot className="h-4 w-4" />
          IA
        </Link>
        <Link to="/categories/CYBERSEC" className="inline-flex items-center gap-2 px-6 py-3 border border-border rounded-lg hover:bg-muted transition-colors">
          <Shield className="h-4 w-4" />
          Cybersec
        </Link>
      </div>
    </div>
  );
}