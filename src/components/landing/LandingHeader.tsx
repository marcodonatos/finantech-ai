
import { useState } from "react";

import {
  Wallet,
  Menu,
  X,
  ArrowRight,
} from "lucide-react";

interface LandingHeaderProps {
  onLogin: () => void;
  onRegister: () => void;
}

const navigation = [
  { label: "Funcionalidades", href: "#funcionalidades" },
  { label: "Benefícios", href: "#beneficios" },
  { label: "Assistente IA", href: "#assistente" },
  { label: "Planos", href: "#planos" },
];

export default function LandingHeader({
  onLogin,
  onRegister,
}: LandingHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogin() {
    setMenuOpen(false);
    onLogin();
  }

  function handleRegister() {
    setMenuOpen(false);
    onRegister();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-lg">
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

        {/* Identidade visual */}
        <a
          href="#inicio"
          onClick={() => setMenuOpen(false)}
          className="flex shrink-0 items-center gap-3"
          aria-label="FinanTech AI — Início"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-100">
            <Wallet size={24} aria-hidden="true" />
          </div>

          <div>
            <span className="text-xl font-bold tracking-tight text-slate-900">
              FinanTech{" "}
              <span className="text-blue-600">AI</span>
            </span>

            <p className="text-[10px] font-medium tracking-wider text-slate-500">
              INTELIGÊNCIA FINANCEIRA
            </p>
          </div>
        </a>

        {/* Navegação desktop */}
        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-7 lg:flex"
        >
          {navigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-600 transition-colors hover:text-blue-600"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Autenticação desktop */}
        <div className="hidden items-center gap-3 lg:flex">
          <button
            type="button"
            onClick={handleLogin}
            className="rounded-xl px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-blue-600"
          >
            Entrar
          </button>

          <button
            type="button"
            onClick={handleRegister}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            Criar conta
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Botão do menu mobile */}
        <button
          type="button"
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-menu"
          onClick={() => setMenuOpen((current) => !current)}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-slate-100 lg:hidden"
        >
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Navegação mobile */}
      {menuOpen && (
        <nav
          id="landing-mobile-menu"
          aria-label="Navegação mobile"
          className="border-t border-slate-200 bg-white px-4 py-5 lg:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            {navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-600"
              >
                {item.label}
              </a>
            ))}

            <div className="mt-3 grid gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={handleLogin}
                className="rounded-xl border border-blue-200 px-5 py-3 text-sm font-semibold text-blue-600 hover:bg-blue-50"
              >
                Entrar
              </button>

              <button
                type="button"
                onClick={handleRegister}
                className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Criar conta
              </button>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
