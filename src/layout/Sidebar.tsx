
import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  ChartNoAxesCombined,
  BrainCircuit,
  Settings,
  Wallet,
  CreditCard,
  X,
} from "lucide-react";

interface SidebarProps {
  activePage: string;
  onNavigate: (page: string) => void;
  open: boolean;
  onClose: () => void;
}

const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Movimentações", icon: ArrowLeftRight },
  { label: "Planejamento", icon: Target },
  { label: "Investimentos", icon: ChartNoAxesCombined },
  { label: "Assistente IA", icon: BrainCircuit },
  { label: "Assinatura", icon: CreditCard },
  { label: "Configurações", icon: Settings },
];

export default function Sidebar({
  activePage,
  onNavigate,
  open,
  onClose,
}: SidebarProps) {
  return (
    <>
      {/* Fundo do menu mobile */}
      {open && (
        <button
          type="button"
          aria-label="Fechar menu lateral"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Menu lateral */}
      <aside
        id="main-sidebar"
        className={`
          fixed inset-y-0 left-0 z-50
          flex h-dvh w-64 shrink-0 flex-col
          overflow-y-auto
          border-r border-slate-200 bg-white
          transition-transform duration-300 ease-in-out
          lg:sticky lg:top-0 lg:self-start
          lg:visible lg:translate-x-0
          ${
            open
              ? "visible translate-x-0"
              : "invisible -translate-x-full"
          }
        `}
      >
        {/* Identidade visual */}
        <div className="flex min-h-20 shrink-0 items-center justify-between border-b border-slate-100 px-5 py-5">

          <div className="flex min-w-0 items-center gap-3">

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Wallet size={23} strokeWidth={2.2} />
            </div>

            <div className="min-w-0">
              <span className="block text-xl font-bold tracking-tight text-slate-900">
                FinanTech
              </span>

              <p className="text-xs font-semibold tracking-wide text-blue-600">
                AI Finance
              </p>
            </div>

          </div>

          {/* Fechar menu no celular */}
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          >
            <X size={20} />
          </button>

        </div>

        {/* Navegação principal */}
        <div className="flex flex-1 flex-col px-4 py-6">

          <p className="mb-4 px-3 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
            Menu principal
          </p>

          <nav
            aria-label="Menu principal"
            className="space-y-1.5"
          >
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.label;

              return (
                <button
                  key={item.label}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    onNavigate(item.label);
                    onClose();
                  }}
                  className={`
                    relative flex w-full items-center gap-3
                    rounded-xl px-4 py-3
                    text-left text-sm font-medium
                    transition-colors duration-200
                    ${
                      active
                        ? "bg-blue-50 font-semibold text-blue-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }
                  `}
                >
                  {/* Indicador da página ativa */}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-blue-600"
                    />
                  )}

                  <Icon
                    size={20}
                    strokeWidth={active ? 2.2 : 1.8}
                    className="shrink-0"
                    aria-hidden="true"
                  />

                  <span>{item.label}</span>

                </button>
              );
            })}
          </nav>

          {/* Card institucional */}
          <div className="mt-auto pt-8">

            <div className="rounded-2xl border border-blue-100 bg-blue-50/80 p-4">

              <div className="mb-3 flex items-center gap-2.5">

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <BrainCircuit size={20} />
                </div>

                <span className="text-sm font-bold text-blue-700">
                  FinanTech AI
                </span>

              </div>

              <p className="text-xs leading-relaxed text-slate-600">
                Organize suas finanças e tome decisões
                mais conscientes.
              </p>

            </div>

            <p className="mt-4 text-center text-[11px] text-slate-500">
              FinanTech AI
            </p>

          </div>

        </div>
      </aside>
    </>
  );
}
