
import { useMemo } from "react";
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import { useTransactions } from "../../hooks/useTransactions";
import { useBudgetContext } from "../../hooks/useBudgetContext";
import { calculateBudgetForecast } from "../../utils/budgetForecast";

function currency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

interface BudgetForecastProps {
  month: string;
}

export default function BudgetForecast({ month }: BudgetForecastProps) {
  const { transactions } = useTransactions();
  const { budgets } = useBudgetContext();

  const forecasts = useMemo(
    () => calculateBudgetForecast(
      budgets,
      transactions,
      month
    ),
    [budgets, transactions, month]
  );

  if (forecasts.length === 0) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h3 className="font-bold text-slate-900">
          Projeção de gastos
        </h3>
        <p className="mt-2 text-sm text-slate-500">
          Cadastre orçamentos para visualizar previsões
          de gastos do mês atual.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <TrendingUp size={22} />
        </div>

        <div>
          <h3 className="font-bold text-slate-900">
            Projeção inteligente de gastos
          </h3>
          <p className="text-sm text-slate-500">
            Estimativa baseada na média diária de despesas.
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {forecasts.map((forecast) => {
          const isHighRisk = forecast.risk === "high";

          const color =
            forecast.risk === "high"
              ? "bg-red-500"
              : forecast.risk === "medium"
                ? "bg-amber-500"
                : "bg-blue-600";

          return (
            <div
              key={forecast.category}
              className="rounded-xl border border-slate-100 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-3">
                <h4 className="font-semibold text-slate-900">
                  {forecast.category}
                </h4>

                {isHighRisk ? (
                  <AlertTriangle
                    size={19}
                    className="text-red-500"
                  />
                ) : (
                  <CheckCircle2
                    size={19}
                    className="text-emerald-500"
                  />
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">
                    Gasto atual
                  </p>
                  <p className="font-semibold text-slate-900">
                    {currency(forecast.spent)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Previsão até o fim do mês
                  </p>
                  <p className="font-semibold text-slate-900">
                    {currency(forecast.projectedTotal)}
                  </p>
                </div>
              </div>

              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${color}`}
                  style={{
                    width: `${Math.min(
                      forecast.projectedPercentage,
                      100
                    )}%`,
                  }}
                />
              </div>

              <p className="mt-3 text-xs text-slate-500">
                {forecast.projectedDifference >= 0
                  ? `Previsão de saldo: ${currency(
                      forecast.projectedDifference
                    )}`
                  : `Possível excesso: ${currency(
                      Math.abs(forecast.projectedDifference)
                    )}`}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
