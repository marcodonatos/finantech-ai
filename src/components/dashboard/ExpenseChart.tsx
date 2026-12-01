import { useMemo } from "react";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { ChartPie } from "lucide-react";

import type { Transaction } from "../../types";

import {
  formatCurrency,
  formatPercentage,
} from "../../utils/formatters";

interface ExpenseChartProps {
  transactions: Transaction[];
}

const COLORS = [
  "#2563eb",
  "#f97316",
  "#10b981",
  "#a855f7",
  "#ec4899",
  "#eab308",
  "#06b6d4",
  "#ef4444",
];

export default function ExpenseChart({
  transactions,
}: ExpenseChartProps) {
  const expenseData = useMemo(() => {
    const categories = new Map<string, number>();

    transactions
      .filter(
        (transaction) => transaction.type === "expense"
      )
      .forEach((transaction) => {
        const category =
          transaction.category.trim() || "Outros";

        categories.set(
          category,
          (categories.get(category) ?? 0) +
            transaction.amount
        );
      });

    return Array.from(categories.entries())
      .map(([name, value]) => ({
        name,
        value,
      }))
      .filter((item) => item.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const totalExpenses = useMemo(
    () =>
      expenseData.reduce(
        (total, item) => total + item.value,
        0
      ),
    [expenseData]
  );

  return (
    <section
      className="
        min-w-0 rounded-2xl
        border border-slate-200
        bg-white p-3 shadow-sm
        sm:p-5 lg:p-6
      "
    >
      {/* Cabeçalho */}
      <div className="mb-4 sm:mb-6">
        <h3 className="text-sm font-bold text-slate-900 sm:text-base">
          Despesas por categoria
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
          Distribuição dos seus gastos cadastrados
        </p>
      </div>

      {expenseData.length > 0 ? (
        <>
          {/* Gráfico responsivo */}
          <div
            className="
              relative h-[220px] w-full min-w-0
              sm:h-[260px]
              lg:h-[280px]
            "
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              debounce={100}
            >
              <PieChart>
                <Pie
                  data={expenseData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="65%"
                  outerRadius="90%"
                  paddingAngle={
                    expenseData.length > 1 ? 3 : 0
                  }
                  stroke="#ffffff"
                  strokeWidth={2}
                  animationDuration={500}
                >
                  {expenseData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={
                        COLORS[index % COLORS.length]
                      }
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value, name) => [
                    formatCurrency(Number(value ?? 0)),
                    String(name),
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    backgroundColor: "#ffffff",
                    fontSize: 12,
                    padding: "10px",
                    boxShadow:
                      "0 4px 12px rgba(15, 23, 42, 0.08)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Valor central */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="w-[36%] text-center">
                <p className="text-[10px] font-medium text-slate-500 sm:text-xs">
                  Total de despesas
                </p>

                <p
                  title={formatCurrency(totalExpenses)}
                  className="
                    mt-1 text-sm font-bold
                    leading-tight tracking-tight
                    text-slate-900 tabular-nums
                    [overflow-wrap:anywhere]
                    sm:text-lg
                  "
                >
                  {formatCurrency(totalExpenses)}
                </p>
              </div>
            </div>
          </div>

          {/* Legenda personalizada */}
          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-slate-700 sm:text-sm">
                Distribuição por categoria
              </h4>

              <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-500 sm:text-xs">
                {expenseData.length}{" "}
                {expenseData.length === 1
                  ? "categoria"
                  : "categorias"}
              </span>
            </div>

            <div className="space-y-4">
              {expenseData.map((item, index) => {
                const color =
                  COLORS[index % COLORS.length];

                const share =
                  totalExpenses > 0
                    ? (item.value / totalExpenses) * 100
                    : 0;

                return (
                  <div
                    key={item.name}
                    className="min-w-0 space-y-2"
                  >
                    {/* Categoria e valor */}
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: color,
                          }}
                        />

                        <span className="min-w-0 text-xs font-medium text-slate-700 [overflow-wrap:anywhere] sm:text-sm">
                          {item.name}
                        </span>
                      </div>

                      <span className="max-w-full text-xs font-semibold text-slate-900 tabular-nums [overflow-wrap:anywhere] sm:text-sm">
                        {formatCurrency(item.value)}
                      </span>
                    </div>

                    {/* Barra de participação */}
                    <div className="flex items-center gap-3">
                      <div
                        role="progressbar"
                        aria-label={`Participação de ${item.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={share}
                        className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100"
                      >
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${share}%`,
                            backgroundColor: color,
                          }}
                        />
                      </div>

                      <span className="min-w-[56px] shrink-0 text-right text-[11px] font-medium text-slate-500 tabular-nums">
                        {formatPercentage(share)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* Estado vazio */
        <div className="flex min-h-[220px] flex-col items-center justify-center px-4 text-center sm:min-h-[280px]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <ChartPie size={26} aria-hidden="true" />
          </div>

          <p className="text-sm font-medium text-slate-600">
            Nenhuma despesa encontrada
          </p>

          <p className="mt-2 max-w-[240px] text-xs leading-relaxed text-slate-400">
            Cadastre uma despesa ou selecione outro
            período para visualizar a distribuição
            dos seus gastos.
          </p>
        </div>
      )}
    </section>
  );
}