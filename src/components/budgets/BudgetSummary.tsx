
import { useMemo } from "react";
import {
  Wallet,
  CreditCard,
  PiggyBank,
  ChartPie,
} from "lucide-react";

import { useTransactions } from "../../hooks/useTransactions";
import { useBudgetContext } from "../../hooks/useBudgetContext";
import { calculateBudgetSummary } from "../../utils/budgetSummary";

function formatCurrency(value: number) {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

interface BudgetSummaryProps {
  month: string;
}

export default function BudgetSummary({ month }: BudgetSummaryProps) {
  const { transactions } = useTransactions();
  const { budgets } = useBudgetContext();

  const summary = useMemo(
    () => calculateBudgetSummary(
      budgets,
      transactions,
      month
    ),
    [budgets, transactions, month]
  );

  const cards = [
    {
      title: "Orçamento total",
      value: formatCurrency(summary.totalBudget),
      icon: Wallet,
      color: "text-blue-600",
      background: "bg-blue-50",
    },
    {
      title: "Total gasto",
      value: formatCurrency(summary.totalSpent),
      icon: CreditCard,
      color: "text-red-600",
      background: "bg-red-50",
    },
    {
      title: "Saldo disponível",
      value: formatCurrency(summary.remaining),
      icon: PiggyBank,
      color:
        summary.remaining >= 0
          ? "text-emerald-600"
          : "text-red-600",
      background:
        summary.remaining >= 0
          ? "bg-emerald-50"
          : "bg-red-50",
    },
    {
      title: "Utilização",
      value: `${summary.percentage.toFixed(1)}%`,
      icon: ChartPie,
      color: "text-violet-600",
      background: "bg-violet-50",
    },
  ];

  return (
    <section className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className={`rounded-xl p-3 ${card.background}`}>
                  <Icon size={21} className={card.color} />
                </div>

                <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-500">
                        {card.title}
                    </p>

                    <h3 className="mt-1 break-words text-xl font-bold text-slate-900">
                        {card.value}
                    </h3>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900">
            Utilização do orçamento
          </h3>

          <span className="text-sm text-slate-500">
            {summary.percentage.toFixed(1)}%
          </span>
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${
              summary.percentage > 100
                ? "bg-red-500"
                : summary.percentage >= 80
                  ? "bg-amber-500"
                  : "bg-blue-600"
            }`}
            style={{
              width: `${Math.min(
                summary.percentage,
                100
              )}%`,
            }}
          />
        </div>

        <p className="mt-3 text-sm text-slate-500">
          {summary.exceededCategories} categorias acima
          do limite e {summary.warningCategories} em atenção.
        </p>
      </div>
    </section>
  );
}
