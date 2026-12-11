
import {
  Check,
  Crown,
  Wallet,
  Lock,
} from "lucide-react";

import type {
  AvailablePlan,
  SubscriptionPlan,
  SubscriptionFeature,
} from "../../types/subscription";

import {
  formatCurrency,
} from "../../utils/formatters";

interface PlanComparisonProps {
  plans: AvailablePlan[];
  currentPlan: SubscriptionPlan | null;
}

const FEATURES: {
  key: SubscriptionFeature;
  label: string;
  planned?: boolean;
}[] = [
  {
    key: "financialDashboard",
    label: "Dashboard financeiro",
  },
  {
    key: "transactions",
    label: "Controle de movimentações",
  },
  {
    key: "budgets",
    label: "Controle de orçamentos",
  },
  {
    key: "goals",
    label: "Metas financeiras",
  },
  {
    key: "investments",
    label: "Controle de investimentos",
  },
  {
    key: "marketIndicators",
    label: "Indicadores de mercado",
  },
  {
    key: "financialAlerts",
    label: "Alertas financeiros",
  },
  {
    key: "dataExport",
    label: "Exportação de dados",
  },
  {
    key: "aiAssistant",
    label: "Assistente financeiro com IA",
    planned: true,
  },
  {
    key: "advancedReports",
    label: "Relatórios avançados",
    planned: true,
  },
  {
    key: "advancedInsights",
    label: "Insights personalizados",
    planned: true,
  },
  {
    key: "advancedPlanning",
    label: "Planejamento avançado",
    planned: true,
  },
  {
    key: "prioritySupport",
    label: "Suporte prioritário",
    planned: true,
  },
];

export default function PlanComparison({
  plans,
  currentPlan,
}: PlanComparisonProps) {
  const orderedPlans = [...plans].sort(
    (a, b) =>
      Number(a.id === "PREMIUM") -
      Number(b.id === "PREMIUM")
  );

  return (
    <section className="space-y-4">

      <div>
        <h2 className="text-xl font-bold text-slate-900">
          Conheça nossos planos
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Compare os benefícios de cada plano.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

        {orderedPlans.map((plan) => {
          const premium = plan.id === "PREMIUM";

          const current = currentPlan === plan.id;

          const Icon = premium ? Crown : Wallet;

          return (
            <article
              key={plan.id}
              className={`flex flex-col rounded-2xl border bg-white p-5 shadow-sm sm:p-6 ${
                premium
                  ? "border-blue-300"
                  : "border-slate-200"
              }`}
            >

              <div className="flex flex-wrap items-center justify-between gap-3">

                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon size={25} />
                </div>

                {current ? (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    Plano atual
                  </span>
                ) : !plan.available ? (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    Em breve
                  </span>
                ) : null}

              </div>

              <h3 className="mt-5 text-xl font-bold text-slate-900">
                {plan.name}
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                {premium
                  ? "Mais recursos para evoluir sua organização financeira."
                  : "Tudo o que você precisa para organizar suas finanças."}
              </p>

              <div className="mt-6 flex items-baseline gap-1">

                <span className="text-3xl font-bold text-slate-900">
                  {formatCurrency(
                    plan.monthlyPriceInCents / 100
                  )}
                </span>

                <span className="text-sm text-slate-500">
                  /mês
                </span>

              </div>

              <p className="mt-1 text-xs text-slate-500">
                {premium
                  ? "Preço mensal previsto"
                  : "Plano gratuito"}
              </p>

              <div className="my-6 border-t border-slate-100" />

              <ul className="flex-1 space-y-3">

                {FEATURES.filter(
                  (feature) =>
                    plan.features[feature.key]
                ).map((feature) => (
                  <li
                    key={feature.key}
                    className="flex items-start gap-3 text-sm text-slate-600"
                  >

                    <Check
                      size={17}
                      className="mt-0.5 shrink-0 text-emerald-600"
                    />

                    <span>
                      {feature.label}

                      {feature.planned && (
                        <span className="ml-2 text-xs text-blue-600">
                          Em breve
                        </span>
                      )}
                    </span>

                  </li>
                ))}

              </ul>

              <button
                type="button"
                disabled
                className="mt-7 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-500"
              >
                {!current && <Lock size={16} />}

                {current
                  ? "Seu plano atual"
                  : "Contratação indisponível"}
              </button>

            </article>
          );
        })}

      </div>
    </section>
  );
}
