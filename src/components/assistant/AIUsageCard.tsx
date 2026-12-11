
import {
  Sparkles,
  RefreshCw,
  Clock,
  AlertCircle,
} from "lucide-react";

import type {
  AIUsageCounter,
  AIUsageResponse,
} from "../../types/aiUsage";

interface AIUsageCardProps {
  usage: AIUsageResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

interface UsageProgressProps {
  title: string;
  counter: AIUsageCounter;
}

function UsageProgress({
  title,
  counter,
}: UsageProgressProps) {
  const percentage = Math.min(
    100,
    (counter.used / counter.limit) * 100
  );

  const exhausted = counter.remaining === 0;

  return (
    <div className="min-w-0 space-y-3">
      <p className="text-sm font-medium text-slate-500">
        {title}
      </p>

      <p className="text-2xl font-bold text-slate-900">
        {counter.used}
        <span className="text-base font-medium text-slate-400">
          {" / "}{counter.limit}
        </span>
      </p>

      <div
        role="progressbar"
        aria-label={title}
        aria-valuemin={0}
        aria-valuemax={counter.limit}
        aria-valuenow={Math.min(
          counter.used,
          counter.limit
        )}
        className="h-2.5 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={`h-full rounded-full transition-all ${
            exhausted
              ? "bg-red-500"
              : percentage >= 80
                ? "bg-amber-500"
                : "bg-blue-600"
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p
        className={`text-xs ${
          exhausted
            ? "font-medium text-red-600"
            : "text-slate-500"
        }`}
      >
        {exhausted
          ? "Limite atingido"
          : `${counter.remaining} solicitações restantes`}
      </p>
    </div>
  );
}

export default function AIUsageCard({
  usage,
  loading,
  error,
  onRefresh,
}: AIUsageCardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

      {/* Cabeçalho */}

      <div className="flex items-center justify-between gap-3">

        <div className="flex min-w-0 items-center gap-3">

          <div className="shrink-0 rounded-xl bg-blue-50 p-3 text-blue-600">
            <Sparkles size={22} />
          </div>

          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900">
              Consumo do Assistente IA
            </h3>

            <p className="text-xs text-slate-500">
              Acompanhe os limites do seu plano
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Atualizar consumo"
          title="Atualizar consumo"
          className="shrink-0 rounded-lg border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
        </button>

      </div>

      {/* Carregamento */}

      {loading ? (
        <p
          role="status"
          className="mt-5 text-sm text-slate-500"
        >
          Consultando consumo...
        </p>
      ) : error ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={18} className="shrink-0" />
          <span>{error}</span>
        </div>
      ) : usage ? (
        <>
          {/* Plano atual */}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">

            <span className="text-sm text-slate-500">
              Plano atual
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                usage.plan === "PREMIUM"
                  ? "bg-blue-100 text-blue-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {usage.plan === "PREMIUM"
                ? "FinanTech Premium"
                : "FinanTech Free"}
            </span>

          </div>

          {/* Contadores */}

          <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">

            <UsageProgress
              title="Limite diário"
              counter={usage.daily}
            />

            <UsageProgress
              title="Limite mensal"
              counter={usage.monthly}
            />

          </div>

          {/* Renovação */}

          <div className="mt-5 flex items-start gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">

            <Clock size={15} className="shrink-0" />

            <span>
              Os limites são renovados no início de
              cada dia e mês, no horário de Brasília.
            </span>

          </div>

          {!usage.assistantEnabled && (
            <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              O Assistente IA está temporariamente
              indisponível. As cotas apresentadas
              não significam que o serviço está ativo.
            </div>
          )}

        </>
      ) : (
        <p className="mt-5 text-sm text-slate-500">
          Informações de consumo indisponíveis.
        </p>
      )}

    </section>
  );
}
