
import {
  Clock,
  Eye,
  Target,
  Smartphone,
  CheckCircle,
  ArrowRight,
  TrendingUp,
  Wallet,
  ChartNoAxesCombined,
} from "lucide-react";

interface BenefitsSectionProps {
  onRegister: () => void;
}

const benefits = [
  {
    icon: Clock,
    title: "Economize tempo",
    description:
      "Centralize suas informações financeiras sem depender de várias ferramentas ou planilhas.",
  },
  {
    icon: Eye,
    title: "Tenha mais clareza",
    description:
      "Entenda para onde seu dinheiro está indo e identifique oportunidades de melhorar seus hábitos.",
  },
  {
    icon: Target,
    title: "Planeje seu futuro",
    description:
      "Transforme seus objetivos em metas concretas e acompanhe cada etapa da sua evolução.",
  },
  {
    icon: Smartphone,
    title: "Acesse de qualquer lugar",
    description:
      "Utilize a plataforma pelo computador, tablet ou celular, com uma interface responsiva.",
  },
];

const highlights = [
  "Informações financeiras centralizadas",
  "Interface simples e intuitiva",
  "Acompanhamento de metas e orçamento",
  "Mais autonomia nas decisões financeiras",
];

export default function BenefitsSection({
  onRegister,
}: BenefitsSectionProps) {
  return (
    <section
      id="beneficios"
      className="relative isolate scroll-mt-24 overflow-hidden bg-slate-50 py-20 sm:py-24 lg:py-28"
    >
      {/* Elemento decorativo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-48 top-0 -z-10 h-[500px] w-[500px] rounded-full bg-blue-100/60 blur-3xl"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Apresentação */}
        <div className="mx-auto mb-14 max-w-3xl text-center">

          <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
            Benefícios
          </span>

          <h2 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Mais organização.{" "}
            <span className="text-blue-600">
              Menos preocupação.
            </span>
          </h2>

          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            Construa uma relação mais consciente com seu
            dinheiro e tenha ferramentas para planejar
            cada etapa da sua vida financeira.
          </p>
        </div>

        {/* Cards de benefícios */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          {benefits.map((benefit) => {
            const Icon = benefit.icon;

            return (
              <article
                key={benefit.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-200 hover:shadow-md"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon
                    size={25}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </div>

                <h3 className="text-lg font-bold text-slate-900">
                  {benefit.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {benefit.description}
                </p>
              </article>
            );
          })}
        </div>

        {/* Destaque comercial */}
        <div className="relative mt-14 isolate overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-blue-800 p-7 text-white shadow-xl shadow-blue-200/50 sm:p-10 lg:p-14">

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 -top-28 -z-10 h-80 w-80 rounded-full bg-white/10"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-40 -left-32 -z-10 h-96 w-96 rounded-full bg-white/5"
          />

          <div className="grid items-center gap-10 lg:grid-cols-2">

            {/* Conteúdo */}
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-medium">
                <TrendingUp size={16} aria-hidden="true" />
                Evolução financeira
              </div>

              <h3 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
                Seu futuro começa com suas decisões
                de hoje.
              </h3>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-blue-100">
                O FinanTech AI reúne ferramentas para
                ajudar você a entender suas finanças,
                organizar seus recursos e planejar
                seus próximos passos.
              </p>

              <button
                type="button"
                onClick={onRegister}
                className="mt-8 inline-flex min-h-13 items-center justify-center gap-2 rounded-xl bg-white px-6 py-4 text-sm font-bold text-blue-700 shadow-lg transition hover:bg-blue-50"
              >
                Criar minha conta
                <ArrowRight size={19} aria-hidden="true" />
              </button>
            </div>

            {/* Diferenciais */}
            <div className="rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm sm:p-7">

              <div className="mb-6 flex items-center gap-3">

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Wallet size={25} aria-hidden="true" />
                </div>

                <div>
                  <h4 className="font-bold">
                    Sua jornada financeira
                  </h4>

                  <p className="text-sm text-blue-100">
                    Organização e planejamento
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {highlights.map((highlight) => (
                  <div
                    key={highlight}
                    className="flex items-start gap-3 rounded-xl bg-white/10 p-3"
                  >
                    <CheckCircle
                      size={20}
                      aria-hidden="true"
                      className="mt-0.5 shrink-0 text-emerald-300"
                    />

                    <span className="text-sm font-medium leading-relaxed">
                      {highlight}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center gap-3 border-t border-white/15 pt-5">

                <ChartNoAxesCombined
                  size={24}
                  aria-hidden="true"
                  className="shrink-0 text-blue-200"
                />

                <p className="text-sm leading-relaxed text-blue-100">
                  Organize seu presente.
                  Planeje seu futuro.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
