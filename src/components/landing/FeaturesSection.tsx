
import {
  Wallet,
  ChartNoAxesCombined,
  Target,
  Calculator,
  TrendingUp,
  Landmark,
  Bell,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";

const features = [
  {
    icon: Wallet,
    title: "Controle financeiro",
    description:
      "Registre suas receitas e despesas, organize suas movimentações por categoria e acompanhe seu saldo.",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Dashboard interativo",
    description:
      "Visualize seus resultados financeiros com gráficos, indicadores e comparações entre períodos.",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Target,
    title: "Metas financeiras",
    description:
      "Defina seus objetivos, registre contribuições e acompanhe seu progresso até alcançar cada meta.",
    color: "bg-violet-50 text-violet-600",
  },
  {
    icon: Calculator,
    title: "Orçamento mensal",
    description:
      "Estabeleça limites de gastos por categoria e acompanhe a utilização do seu orçamento.",
    color: "bg-amber-50 text-amber-600",
  },
  {
    icon: TrendingUp,
    title: "Gestão de investimentos",
    description:
      "Organize sua carteira, acompanhe os valores registrados e visualize a distribuição dos seus investimentos.",
    color: "bg-cyan-50 text-cyan-600",
  },
  {
    icon: Landmark,
    title: "Mercado financeiro",
    description:
      "Consulte indicadores econômicos como Selic, CDI, IPCA e dólar, com dados disponibilizados pelo Banco Central.",
    color: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: Bell,
    title: "Alertas financeiros",
    description:
      "Identifique situações que merecem atenção, como aumento de despesas e desequilíbrio no orçamento.",
    color: "bg-rose-50 text-rose-600",
  },
  {
    icon: CalendarDays,
    title: "Planejamento financeiro",
    description:
      "Compare seus resultados mensais, acompanhe seus hábitos e organize suas próximas decisões financeiras.",
    color: "bg-orange-50 text-orange-600",
  },
  {
    icon: ShieldCheck,
    title: "Controle dos seus dados",
    description:
      "Gerencie sua conta, consulte os documentos de privacidade e utilize os recursos de exportação e exclusão de dados.",
    color: "bg-teal-50 text-teal-600",
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="funcionalidades"
      className="scroll-mt-24 bg-white py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Apresentação */}
        <div className="mx-auto mb-14 max-w-3xl text-center">

          <span className="inline-flex rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
            Funcionalidades
          </span>

          <h2 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Tudo o que você precisa para{" "}
            <span className="text-blue-600">
              evoluir financeiramente.
            </span>
          </h2>

          <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
            Ferramentas desenvolvidas para simplificar
            sua organização financeira e ajudar você
            a planejar seu futuro.
          </p>
        </div>

        {/* Cards de funcionalidades */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <article
                key={feature.title}
                className="group rounded-2xl border border-slate-200 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg hover:shadow-slate-200/60 sm:p-7"
              >
                <div
                  className={`mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${feature.color}`}
                >
                  <Icon
                    size={27}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </div>

                <h3 className="text-lg font-bold text-slate-900 transition-colors group-hover:text-blue-600">
                  {feature.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
