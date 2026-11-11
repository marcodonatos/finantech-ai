
import { useMemo } from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import type { Transaction } from "../../types";
import type { FinancialPeriod } from "../../utils/financialFilters";

import { calculateCashFlow } from "../../utils/cashFlowCalculations";

interface CashFlowChartProps {
  transactions: Transaction[];
  period: FinancialPeriod;
}

const currency = (value: number) =>
  value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export default function CashFlowChart({
  transactions,
  period,
}: CashFlowChartProps) {
  const data = useMemo(
    () => calculateCashFlow(transactions),
    [transactions]
  );

  const periodLabel: Record<FinancialPeriod, string> = {
    month: "Mês atual",
    "3m": "Últimos 3 meses",
    "6m": "Últimos 6 meses",
    all: "Todo o período",
  };

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="mb-6 text-center">
        <h3 className="font-bold text-slate-900">
          Fluxo financeiro
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Comparativo mensal de receitas e despesas
        </p>

        <p className="mt-1 text-xs text-blue-600">
          {periodLabel[period]}
        </p>
      </div>

      {data.length === 0 ? (
        <div className="flex h-[280px] items-center justify-center text-center">
          <p className="text-sm text-slate-500">
            Nenhuma movimentação encontrada neste período.
          </p>
        </div>
      ) : (
        <div className="h-[300px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{
                top: 10,
                right: 10,
                left: -15,
                bottom: 10,
              }}
              barGap={4}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={false}
              />

              <YAxis
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value: number) =>
                  value >= 1000
                    ? `${(value / 1000).toLocaleString("pt-BR")} mil`
                    : String(value)
                }
              />

              <Tooltip
                formatter={(value, name) => [
                  currency(Number(value ?? 0)),
                  name === "income" || name === "Receitas"
                    ? "Receitas"
                    : "Despesas",
                ]}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                }}
              />

             
              <Legend
                verticalAlign="bottom"
                align="center"
                wrapperStyle={{ paddingTop: 12 }}
                content={() => (
                  <div className="flex items-center justify-center gap-4 pt-3">
                    <span className="flex items-center gap-1.5 text-blue-600">
                      <span className="h-3 w-3 rounded-sm bg-blue-600" />
                      Receitas
                    </span>

                    <span className="flex items-center gap-1.5 text-rose-400">
                      <span className="h-3 w-3 rounded-sm bg-rose-400" />
                      Despesas
                    </span>
                  </div>
                )}
              />


              <Bar
                dataKey="income"
                name="Receitas"
                fill="#2563eb"
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
              />

              <Bar
                dataKey="expenses"
                name="Despesas"
                fill="#fb7185"
                radius={[6, 6, 0, 0]}
                maxBarSize={40}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
