
import { useMemo } from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  CalendarRange,
} from "lucide-react";

import type { Transaction } from "../../types";

import {
  calculateMonthlyComparison,
} from "../../utils/monthlyComparison";

interface Props {
  transactions: Transaction[];
}

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

function Variation({
  value,
  inverse = false,
}: {
  value: number | null;
  inverse?: boolean;
}) {
  if (value === null) {
    return (
      <span className="text-xs text-slate-500">
        Sem base de comparação
      </span>
    );
  }

  const favorable = inverse ? value <= 0 : value >= 0;
  const Icon =
    value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus;

  return (
    <div
      className={`flex items-center gap-1 text-sm font-medium ${
        favorable ? "text-emerald-600" : "text-rose-600"
      }`}
    >
      <Icon size={16} />
      {value > 0 ? "+" : ""}
      {value.toFixed(1)}%
    </div>
  );
}

export default function MonthlyComparison({
  transactions,
}: Props) {
  const comparison = useMemo(
    () => calculateMonthlyComparison(transactions),
    [transactions]
  );

  const { current, incomeChange, expensesChange, balanceDifference } =
    comparison;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          <CalendarRange size={22} />
        </div>

        <div>
          <h3 className="font-bold text-slate-900">
            Comparativo mensal
          </h3>
          <p className="text-sm text-slate-500">
            Mês atual em relação ao mês anterior
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article className="rounded-xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Receitas</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {currency(current.income)}
          </p>
          <div className="mt-2">
            <Variation value={incomeChange} />
          </div>
        </article>

        <article className="rounded-xl bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Despesas</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {currency(current.expenses)}
          </p>
          <div className="mt-2">
            <Variation value={expensesChange} inverse />
          </div>
        </article>
      </div>

      <article className="mt-4 rounded-xl bg-blue-50 p-4">
        <p className="text-sm text-slate-600">
          Saldo do mês
        </p>

        <p className="mt-2 text-2xl font-bold text-slate-900">
          {currency(current.balance)}
        </p>

        <p
          className={`mt-2 text-sm font-medium ${
            balanceDifference >= 0
              ? "text-emerald-700"
              : "text-rose-600"
          }`}
        >
          {balanceDifference >= 0 ? "+" : ""}
          {currency(balanceDifference)} em relação ao mês anterior
        </p>
      </article>
    </section>
  );
}
