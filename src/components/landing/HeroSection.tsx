
import {
  ArrowRight,
  Sparkles,
  CheckCircle,
  ChartNoAxesCombined,
  Wallet,
  Target,
  TrendingUp,
} from "lucide-react";

interface HeroSectionProps {
  onRegister: () => void;
}

const highlights = [
  "Controle de gastos",
  "Metas financeiras",
  "Gestão de investimentos",
];

const features = [
  {
    icon: Wallet,
    title: "Organize",
    description: "Suas receitas e despesas",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Acompanhe",
    description: "Sua evolução financeira",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Target,
    title: "Planeje",
    description: "Seus objetivos financeiros",
    color: "bg-violet-50 text-violet-600",
  },
  {
    icon: TrendingUp,
    title: "Gerencie",
    description: "Sua carteira de investimentos",
    color: "bg-amber-50 text-amber-600",
  },
];

export default function HeroSection({
  onRegister,
}: HeroSectionProps) {
  return (
    <section
      id="inicio"
      className="relative isolate scroll-mt-24 overflow-hidden bg-gradient-to-b from-blue-50 via-white to-white"
    >
      {/* Elementos decorativos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[500px] w-[500px] rounded-full bg-blue-200/30 blur-3xl"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -left-40 -z-10 h-96 w-96 rounded-full bg-sky-100/50 blur-3xl"
      />

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-32">

        {/* Apresentação principal */}
        <div className="text-center lg:text-left">

          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 sm:text-sm">
            <Sparkles size={16} aria-hidden="true" />
            Inteligência para suas finanças
          </div>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl xl:text-6xl">
            Assuma o controle da sua{" "}
            <span className="text-blue-600">
              vida financeira.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg lg:mx-0">
            Organize seus gastos, acompanhe seus investimentos
            e transforme seus objetivos em conquistas com uma
            plataforma financeira simples, moderna e intuitiva.
          </p>

          {/* Chamadas para ação */}
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">

            <button
              type="button"
              onClick={onRegister}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 sm:text-base"
            >
              Começar gratuitamente
              <ArrowRight size={20} aria-hidden="true" />
            </button>

            <a
              href="#funcionalidades"
              className="inline-flex min-h-14 items-center justify-center rounded-xl border border-slate-200 bg-white px-7 py-4 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 sm:text-base"
            >
              Conhecer a plataforma
            </a>
          </div>

          {/* Benefícios rápidos */}
          <div className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-3 lg:justify-start">
            {highlights.map((highlight) => (
              <div
                key={highlight}
                className="flex items-center gap-2"
              >
                <CheckCircle
                  size={16}
                  aria-hidden="true"
                  className="shrink-0 text-emerald-600"
                />

                <span className="text-xs font-medium text-slate-600 sm:text-sm">
                  {highlight}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Apresentação visual dos recursos */}
        <div className="relative mx-auto w-full max-w-xl">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60 sm:p-8">

            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
                <Wallet size={25} aria-hidden="true" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Sua vida financeira
                </h2>

                <p className="text-sm text-slate-500">
                  Tudo em um único lugar
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-slate-200 p-4 transition hover:border-blue-200 hover:shadow-sm"
                  >
                    <div
                      className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${feature.color}`}
                    >
                      <Icon size={23} aria-hidden="true" />
                    </div>

                    <h3 className="font-bold text-slate-900">
                      {feature.title}
                    </h3>

                    <p className="mt-1 text-sm leading-relaxed text-slate-500">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
              <TrendingUp
                size={23}
                aria-hidden="true"
                className="shrink-0 text-blue-600"
              />

              <p className="text-sm font-medium text-blue-800">
                Organize seu presente. Planeje seu futuro.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
