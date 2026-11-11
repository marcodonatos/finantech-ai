
import { useState } from "react";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useMarketHistory } from "../../hooks/useMarketHistory";
import type { IndicatorId } from "../../services/marketService";

const colors: Record<IndicatorId, string> = {
  selic: "#2563eb",
  ipca: "#f97316",
  cdi: "#059669",
  dolar: "#7c3aed",
};

const names: Record<IndicatorId, string> = {
  selic: "Meta Selic",
  ipca: "IPCA",
  cdi: "CDI",
  dolar: "Dólar comercial",
};

export default function MarketHistoryChart() {
  const [indicator, setIndicator] =
    useState<IndicatorId>("selic");

  const [months, setMonths] = useState(6);

  const { history, loading, error } =
    useMarketHistory(indicator, months);

  const formatValue = (value: number) =>
    indicator === "dolar"
      ? value.toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
          minimumFractionDigits: 4,
          maximumFractionDigits: 4,
        })
      : `${value.toLocaleString("pt-BR", {
          maximumFractionDigits: 2,
        })}%`;

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-900">
            Evolução dos indicadores
          </h3>

          <p className="text-sm text-slate-500">
            Histórico do mercado financeiro brasileiro
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={indicator}
            onChange={(event) =>
              setIndicator(event.target.value as IndicatorId)
            }
            aria-label="Selecionar indicador"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            {Object.entries(names).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={months}
            onChange={(event) =>
              setMonths(Number(event.target.value))
            }
            aria-label="Selecionar período"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value={3}>3 meses</option>
            <option value={6}>6 meses</option>
            <option value={12}>12 meses</option>
          </select>
        </div>
      </div>

      {loading ? (
        <p role="status" className="py-16 text-center text-slate-500">
          Carregando histórico...
        </p>
      ) : error ? (
        <p role="alert" className="py-16 text-center text-red-600">
          {error}
        </p>
      ) : history.length === 0 ? (
        <p className="py-16 text-center text-slate-500">
          Nenhum dado disponível para o período.
        </p>
      ) : (
        <div className="h-72 w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={history}
              margin={{
                top: 10,
                right: 15,
                left: 0,
                bottom: 5,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="date"
                tick={{ fontSize: 11 }}
                minTickGap={35}
                tickFormatter={(value: string) =>
                  value.slice(0, 5)
                }
              />

              <YAxis
                width={60}
                domain={["auto", "auto"]}
                tick={{ fontSize: 11 }}
                tickFormatter={(value: number) =>
                  value.toLocaleString("pt-BR", {
                    maximumFractionDigits: 2,
                  })
                }
              />

              <Tooltip
                formatter={(value) =>
                  formatValue(Number(value))
                }
              />

              <Line
                type="monotone"
                dataKey="value"
                name={names[indicator]}
                stroke={colors[indicator]}
                strokeWidth={3}
                dot={false}
                activeDot={{ r: 6 }}
                isAnimationActive
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <p className="mt-4 text-xs leading-5 text-slate-400">
        Fonte: Banco Central do Brasil. Os dados
        respeitam as datas de publicação de cada série.
      </p>
    </section>
  );
}
