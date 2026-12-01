import { useMemo } from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import type { Transaction } from "../../types";
import type { FinancialPeriod } from "../../utils/financialFilters";

import { calculateCashFlow } from "../../utils/cashFlowCalculations";
import { formatCurrency } from "../../utils/formatters";

interface CashFlowChartProps {
  transactions: Transaction[];
  period: FinancialPeriod;
}

const compactNumber = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const periodLabel: Record<FinancialPeriod, string> = {
  month: "Mês atual",
  "3m": "Últimos 3 meses",
  "6m": "Últimos 6 meses",
  all: "Todo o período",
};

export default function CashFlowChart({
  transactions,
  period,
}: CashFlowChartProps) {
  const data = useMemo(
    () => calculateCashFlow(transactions),
    [transactions]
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
      {/* Cabeçalho do gráfico */}
      <div className="mb-4 sm:mb-6">
        <h3 className="text-sm font-bold text-slate-900 sm:text-base">
          Fluxo financeiro
        </h3>

        <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
          Comparativo mensal de receitas e despesas
        </p>

        <div className="mt-3">
          <span className="inline-flex rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 sm:text-xs">
            {periodLabel[period]}
          </span>
        </div>
      </div>

      {/* Estado vazio */}
      {data.length === 0 ? (
        <div className="flex h-[220px] flex-col items-center justify-center px-4 text-center sm:h-[300px]">
          <p className="text-sm font-medium text-slate-600">
            Nenhuma movimentação encontrada
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Cadastre movimentações ou selecione outro período.
          </p>
        </div>
      ) : (
        <>
          {/* Gráfico responsivo */}
          <div
            className="
              h-[220px] w-full min-w-0
              sm:h-[260px]
              lg:h-[300px]
              2xl:h-[320px]
            "
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              debounce={100}
            >
              <BarChart
                data={data}
                margin={{
                  top: 10,
                  right: 5,
                  left: 0,
                  bottom: 5,
                }}
                barGap={3}
                barCategoryGap="20%"
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />

                <XAxis
                  dataKey="month"
                  tick={{
                    fontSize: 10,
                    fill: "#64748b",
                  }}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  minTickGap={15}
                  interval="preserveStartEnd"
                />

                <YAxis
                  width={48}
                  tick={{
                    fontSize: 10,
                    fill: "#64748b",
                  }}
                  tickLine={false}
                  axisLine={false}
                  tickCount={5}
                  tickFormatter={(value: number) =>
                    compactNumber.format(value)
                  }
                />

                <Tooltip
                  itemSorter={(item) =>
                    item.dataKey === "income" ? 0 : 1
                  }
                  formatter={(value, name) => [
                    formatCurrency(Number(value ?? 0)),
                    name === "income" || name === "Receitas"
                      ? "Receitas"
                      : "Despesas",
                  ]}
                  cursor={{
                    fill: "#f1f5f9",
                  }}
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    backgroundColor: "#ffffff",
                    fontSize: 12,
                    padding: "10px",
                    boxShadow:
                      "0 4px 12px rgba(15, 23, 42, 0.08)",
                  }}
                  labelStyle={{
                    color: "#0f172a",
                    fontWeight: 600,
                    marginBottom: 6,
                  }}
                  itemStyle={{
                    fontSize: 12,
                  }}
                />

                <Bar
                  dataKey="income"
                  name="Receitas"
                  fill="#2563eb"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={36}
                  animationDuration={500}
                />

                <Bar
                  dataKey="expenses"
                  name="Despesas"
                  fill="#fb7185"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={36}
                  animationDuration={500}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Legenda responsiva */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-100 pt-4">
            <span className="flex items-center gap-2 text-xs font-medium text-slate-600 sm:text-sm">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-sm bg-blue-600"
              />
              Receitas
            </span>

            <span className="flex items-center gap-2 text-xs font-medium text-slate-600 sm:text-sm">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-sm bg-rose-400"
              />
              Despesas
            </span>
          </div>
        </>
      )}
    </section>
  );
}