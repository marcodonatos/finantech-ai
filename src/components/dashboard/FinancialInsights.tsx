
import { CheckCircle2, AlertTriangle, Lightbulb, BrainCircuit } from "lucide-react";
import type { Transaction } from "../../types";
import { generateFinancialInsights } from "../../utils/financialInsights";

interface Props {
  transactions: Transaction[];
}

const styles = {
  success: {
    icon: CheckCircle2,
    color: "text-emerald-600",
    bg: "bg-emerald-50",
  },
  warning: {
    icon: AlertTriangle,
    color: "text-amber-600",
    bg: "bg-amber-50",
  },
  info: {
    icon: Lightbulb,
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
};

export default function FinancialInsights({ transactions }: Props) {
  const insights = generateFinancialInsights(transactions);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <BrainCircuit size={22} />
        </div>

        <div>
          <h3 className="font-bold text-slate-900">
            Análise financeira
          </h3>
          <p className="text-sm text-slate-500">
            Insights sobre suas movimentações
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {insights.map((insight) => {
          const style = styles[insight.type];
          const Icon = style.icon;

          return (
            <article
              key={insight.id}
              className={`flex items-start gap-3 rounded-xl ${style.bg} p-4`}
            >
              <Icon
                size={20}
                className={`mt-0.5 shrink-0 ${style.color}`}
              />

              <div>
                <h4 className="font-semibold text-slate-900">
                  {insight.title}
                </h4>

                <p className="mt-1 text-sm leading-6 text-slate-600">
                  {insight.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
