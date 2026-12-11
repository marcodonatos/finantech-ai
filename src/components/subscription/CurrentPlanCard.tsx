
import {
  Crown,
  Wallet,
  RefreshCw,
  ShieldCheck,
  CalendarDays,
} from "lucide-react";

import { useSubscription } from "../../hooks/useSubscription";

import {
  formatCurrency,
} from "../../utils/formatters";

function formatPeriod(value: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date(value));
}

export default function CurrentPlanCard() {
  const {
    subscription,
    isPremium,
    loading,
    error,
    refreshSubscription,
  } = useSubscription();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

        <div>
          <p className="text-sm font-medium text-slate-500">
            Seu plano atual
          </p>

          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Minha assinatura
          </h2>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void refreshSubscription()}
          className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />

          Atualizar
        </button>
      </div>

      {loading ? (
        <div
          role="status"
          className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500"
        >
          Consultando sua assinatura...
        </div>
      ) : error || !subscription ? (
        <div
          role="alert"
          className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
        >
          {error || "Não foi possível identificar seu plano."}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4">

            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              {isPremium ? (
                <Crown size={28} />
              ) : (
                <Wallet size={28} />
              )}
            </div>

            <div className="min-w-0 flex-1">

              <h3 className="text-xl font-bold text-slate-900">
                {subscription.name}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {isPremium
                  ? "Acesso ao plano Premium"
                  : "Acesso aos recursos gratuitos"}
              </p>

            </div>

            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Acesso {isPremium ? "Premium" : "Free"}
            </span>

          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">

            <p className="text-sm text-slate-500">
              {isPremium
                ? "Preço de referência do plano"
                : "Preço mensal do plano"}
            </p>

            <div className="mt-1 flex items-baseline gap-1">

              <span className="text-3xl font-bold text-slate-900">
                {formatCurrency(
                  subscription.monthlyPriceInCents / 100
                )}
              </span>

              <span className="text-sm text-slate-500">
                /mês
              </span>

            </div>

          </div>

          {isPremium && subscription.currentPeriodEnd && (
            <div className="mt-5 flex items-center gap-3 rounded-xl bg-slate-50 p-4">

              <CalendarDays
                size={20}
                className="shrink-0 text-blue-600"
              />

              <div>
                <p className="text-xs text-slate-500">
                  Término do período atual
                </p>

                <p className="text-sm font-semibold text-slate-800">
                  {formatPeriod(
                    subscription.currentPeriodEnd
                  )}
                </p>
              </div>

            </div>
          )}

          {isPremium && subscription.cancelAtPeriodEnd && (
            <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
              Seu acesso Premium está programado para
              terminar ao final do período atual.
            </div>
          )}

          {!isPremium &&
            subscription.registeredPlan === "PREMIUM" && (
              <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                Sua assinatura Premium não possui acesso
                vigente. Os recursos gratuitos continuam
                disponíveis.
              </div>
            )}

          {!subscription.checkoutEnabled && (
            <div className="mt-5 flex items-center gap-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-700">

              <ShieldCheck
                size={19}
                className="shrink-0"
              />

              A contratação de planos ainda não está disponível.

            </div>
          )}
        </>
      )}
    </section>
  );
}
