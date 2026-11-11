
import {
  Activity,
  RefreshCw,
  TrendingUp,
  BarChart3,
  Landmark,
  DollarSign,
} from "lucide-react";

import { useMarketIndicators } from "../../hooks/useMarketIndicators";

const styles = {
  selic: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    icon: TrendingUp,
  },
  ipca: {
    bg: "bg-orange-50",
    text: "text-orange-600",
    icon: BarChart3,
  },
  cdi: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    icon: Landmark,
  },
  dolar: {
    bg: "bg-violet-50",
    text: "text-violet-700",
    icon: DollarSign,
  },
};

export default function MarketOverview() {
  const { indicators, loading, errors, refresh } =
    useMarketIndicators();

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
            <Activity size={22} />
          </div>

          <div>
            <h3 className="font-bold text-slate-900">
              Mercado financeiro
            </h3>
            <p className="text-sm text-slate-500">
              Indicadores econômicos do Brasil
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-blue-200 px-4 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          {loading ? "Atualizando..." : "Atualizar"}
        </button>
      </div>

      {loading && indicators.length === 0 ? (
        <p
          role="status"
          className="py-8 text-center text-slate-500"
        >
          Consultando indicadores do Banco Central...
        </p>
      ) : indicators.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {indicators.map((indicator) => {
            const style = styles[indicator.id];
            const Icon = style.icon;

            const formattedValue =
              indicator.id === "dolar"
                ? indicator.value.toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                    minimumFractionDigits: 4,
                    maximumFractionDigits: 4,
                  })
                : `${indicator.value.toLocaleString("pt-BR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}%`;

            return (
              <article
                key={indicator.id}
                className={`flex min-w-0 flex-col rounded-2xl ${style.bg} p-4 transition-shadow hover:shadow-md sm:p-5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="min-w-0 text-sm font-semibold text-slate-700">
                    {indicator.name}
                  </h4>

                  <Icon
                    size={20}
                    className={`shrink-0 ${style.text}`}
                  />
                </div>

                <p
                  className={`mt-4 whitespace-nowrap text-xl font-bold tracking-tight sm:text-2xl ${style.text}`}
                >
                  {formattedValue}
                </p>

                <p className="mt-2 text-xs text-slate-600">
                  {indicator.unit}
                </p>

                <div className="mt-auto pt-5">
                  <p className="text-xs text-slate-500">
                    Referência: {indicator.date}
                  </p>

                  <p className="mt-1 break-words text-xs leading-5 text-slate-400">
                    {indicator.source}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="py-8 text-center text-sm text-slate-500">
          Nenhum indicador disponível no momento.
        </p>
      )}

      {errors.length > 0 && (
        <p role="alert" className="mt-4 text-sm text-amber-700">
          Indicadores indisponíveis: {errors.join(", ")}.
          Tente atualizar novamente.
        </p>
      )}

      <p className="mt-5 text-xs leading-5 text-slate-400">
        Dados informativos do Banco Central do Brasil.
        As datas variam conforme a periodicidade de
        publicação de cada indicador. As cotações
        não são necessariamente em tempo real.
      </p>
    </section>
  );
}
