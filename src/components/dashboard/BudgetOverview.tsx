
import { useMemo } from "react";
import { Trash2, Wallet } from "lucide-react";

import { useTransactions } from "../../hooks/useTransactions";
import { useBudgetContext } from "../../hooks/useBudgetContext";
import { calculateBudgetProgress } from "../../utils/budgetCalculations";

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  
  interface BudgetOverviewProps {
  month: string;
}
export default function BudgetOverview({ month }: BudgetOverviewProps) {
  const { transactions } = useTransactions();
  const { budgets, deleteBudget } = useBudgetContext();

  const progress = useMemo(
    () => calculateBudgetProgress(
      budgets,
      transactions,
      month
    ),
    [budgets, transactions, month]
  );



  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <Wallet size={22} />
        </div>

        <div>
          <h3 className="font-bold text-slate-900">
            Orçamento mensal
          </h3>
          <p className="text-sm text-slate-500">
            Acompanhe seus limites de gastos.
          </p>
        </div>
      </div>

      {progress.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Nenhum orçamento cadastrado para este mês.
        </p>
      ) : (
        <div className="space-y-6">
          {progress.map((budget) => {
            const color =
              budget.status === "exceeded"
                ? "bg-red-500"
                : budget.status === "warning"
                  ? "bg-amber-500"
                  : "bg-blue-600";

            return (
              <div key={budget.id} className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <h4 className="font-medium text-slate-800">
                    {budget.category}
                  </h4>

                  <button
                    type="button"
                    onClick={() => deleteBudget(budget.id)}
                    aria-label={`Excluir orçamento de ${budget.category}`}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${color}`}
                    style={{
                      width: `${Math.min(
                        budget.percentage,
                        100
                      )}%`,
                    }}
                  />
                </div>

                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <span className="text-slate-600">
                    {currency(budget.spent)} de{" "}
                    {currency(budget.limit)}
                  </span>

                  <span
                    className={
                      budget.status === "exceeded"
                        ? "font-semibold text-red-600"
                        : budget.status === "warning"
                          ? "font-semibold text-amber-600"
                          : "text-slate-500"
                    }
                  >
                    {budget.percentage.toFixed(1)}%
                  </span>
                </div>

                <p className="text-xs text-slate-500">
                  {budget.remaining >= 0
                    ? `Restam ${currency(budget.remaining)}`
                    : `Limite excedido em ${currency(
                        Math.abs(budget.remaining)
                      )}`}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
