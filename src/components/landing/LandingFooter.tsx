
import {
  Wallet,
  ArrowUp,
  ShieldCheck,
} from "lucide-react";

interface LandingFooterProps {
  onLogin: () => void;
  onRegister: () => void;
  onTerms: () => void;
  onPrivacy: () => void;
}

const platformLinks = [
  {
    label: "Funcionalidades",
    href: "#funcionalidades",
  },
  {
    label: "Demonstração",
    href: "#demonstracao",
  },
  {
    label: "Benefícios",
    href: "#beneficios",
  },
  {
    label: "Assistente IA",
    href: "#assistente",
  },
  {
    label: "Planos",
    href: "#planos",
  },
];

const linkClassName =
  "text-left text-sm text-slate-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-blue-400";

export default function LandingFooter({
  onLogin,
  onRegister,
  onTerms,
  onPrivacy,
}: LandingFooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-950 text-white">

      <div className="mx-auto max-w-7xl px-4 pb-8 pt-16 sm:px-6 lg:px-8 lg:pt-20">

        {/* Conteúdo principal */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">

          {/* Identidade visual */}
          <div>
            <a
              href="#inicio"
              aria-label="FinanTech AI — Início"
              className="inline-flex items-center gap-3"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Wallet size={25} aria-hidden="true" />
              </div>

              <div>
                <span className="text-xl font-bold tracking-tight">
                  FinanTech{" "}
                  <span className="text-blue-400">
                    AI
                  </span>
                </span>

                <p className="text-[10px] font-medium tracking-wider text-slate-400">
                  INTELIGÊNCIA FINANCEIRA
                </p>
              </div>
            </a>

            <p className="mt-5 max-w-xs text-sm leading-relaxed text-slate-400">
              Tecnologia para simplificar sua
              organização financeira e ajudar você
              a planejar seu futuro.
            </p>

            <div className="mt-6 flex items-center gap-2 text-xs text-slate-400">

              <ShieldCheck
                size={18}
                aria-hidden="true"
                className="shrink-0 text-blue-400"
              />

              Privacidade e controle dos seus dados.
            </div>
          </div>

          {/* Navegação da plataforma */}
          <nav aria-label="Links da plataforma">

            <h3 className="mb-5 text-sm font-bold text-white">
              Plataforma
            </h3>

            <ul className="space-y-3">
              {platformLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className={linkClassName}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* Conta */}
          <nav aria-label="Links da conta">

            <h3 className="mb-5 text-sm font-bold text-white">
              Minha conta
            </h3>

            <ul className="space-y-3">

              <li>
                <button
                  type="button"
                  onClick={onLogin}
                  className={linkClassName}
                >
                  Entrar
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={onRegister}
                  className={linkClassName}
                >
                  Criar conta
                </button>
              </li>

              <li>
                <a
                  href="#faq"
                  className={linkClassName}
                >
                  Perguntas frequentes
                </a>
              </li>
            </ul>
          </nav>

          {/* Documentos legais */}
          <nav aria-label="Documentos legais">

            <h3 className="mb-5 text-sm font-bold text-white">
              Legal
            </h3>

            <ul className="space-y-3">

              <li>
                <button
                  type="button"
                  onClick={onTerms}
                  className={linkClassName}
                >
                  Termos de Uso
                </button>
              </li>

              <li>
                <button
                  type="button"
                  onClick={onPrivacy}
                  className={linkClassName}
                >
                  Política de Privacidade
                </button>
              </li>
            </ul>
          </nav>
        </div>

        {/* Direitos autorais */}
        <div className="mt-12 border-t border-slate-800 pt-7">

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">

            <p className="text-xs leading-relaxed text-slate-400">
              © {currentYear} FinanTech AI.
              Todos os direitos reservados.
            </p>

            <a
              href="#inicio"
              className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 transition hover:border-blue-500 hover:text-white"
            >
              Voltar ao topo

              <ArrowUp
                size={15}
                aria-hidden="true"
              />
            </a>
          </div>

          <p className="mt-6 max-w-4xl text-xs leading-relaxed text-slate-500">
            O FinanTech AI é uma plataforma de
            organização e educação financeira.
            As informações disponibilizadas possuem
            caráter informativo e não constituem
            recomendações individualizadas de
            investimento. A plataforma não realiza
            operações financeiras em nome dos usuários.
          </p>
        </div>
      </div>
    </footer>
  );
}
