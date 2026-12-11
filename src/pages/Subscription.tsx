
import {
  useState,
  useEffect,
} from "react";

import {
  CreditCard,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import CurrentPlanCard from "../components/subscription/CurrentPlanCard";

import PlanComparison from "../components/subscription/PlanComparison";

import {
  useSubscription,
} from "../hooks/useSubscription";

import {
  getSubscriptionPlans,
} from "../services/subscriptionService";

import {
  getSessionSnapshot,
  isCurrentSession,
} from "../utils/authSession";

import type {
  SubscriptionPlansResponse,
} from "../types/subscription";

export default function Subscription() {
  const { plan } = useSubscription();

  const [catalog, setCatalog] =
    useState<SubscriptionPlansResponse | null>(
      null
    );

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [attempt, setAttempt] =
    useState(0);

  // ========================================
  // CARREGAR PLANOS
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    const session = getSessionSnapshot();

    setLoading(true);
    setError(null);
    setCatalog(null);

    if (!session) {
      setError(
        "Sua sessão expirou. Faça login novamente."
      );

      setLoading(false);

      return () => controller.abort();
    }

    const canUpdate = () =>
      !controller.signal.aborted &&
      isCurrentSession(session);

    async function loadPlans() {
      try {
        const data = await getSubscriptionPlans(
          controller.signal
        );

        if (canUpdate()) {
          setCatalog(data);
        }

      } catch (requestError) {
        if (canUpdate()) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Não foi possível consultar os planos."
          );
        }

      } finally {
        if (canUpdate()) {
          setLoading(false);
        }
      }
    }

    void loadPlans();

    return () => {
      controller.abort();
    };

  }, [attempt]);

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {/* Cabeçalho da página */}

      <div className="flex items-center gap-4">

        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
          <CreditCard size={24} />
        </div>

        <div className="min-w-0">

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Minha assinatura
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Gerencie seu plano e conheça seus benefícios.
          </p>

        </div>

      </div>

      {/* Plano atual */}

      <CurrentPlanCard />

      {/* Comparação de planos */}

      {loading ? (
        <div
          role="status"
          className="rounded-2xl border border-slate-200 bg-white p-8 text-center"
        >
          <RefreshCw
            size={24}
            className="mx-auto animate-spin text-blue-600"
          />

          <p className="mt-3 text-sm text-slate-500">
            Carregando planos disponíveis...
          </p>
        </div>
      ) : error || !catalog ? (
        <div className="rounded-2xl border border-red-100 bg-white p-6">

          <p
            role="alert"
            className="text-sm text-red-600"
          >
            {error || "Planos indisponíveis."}
          </p>

          <button
            type="button"
            onClick={() => setAttempt(
              (previous) => previous + 1
            )}
            className="mt-4 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Tentar novamente
          </button>

        </div>
      ) : (
        <PlanComparison
          plans={catalog.plans}
          currentPlan={plan}
        />
      )}

      {/* Segurança e transparência */}

      <section className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5">

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <ShieldCheck size={23} />
        </div>

        <div>

          <h3 className="font-semibold text-slate-900">
            Segurança e transparência
          </h3>

          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            A contratação de planos ainda não está
            disponível. Nenhum pagamento será solicitado
            nesta página. O acesso aos seus dados e aos
            recursos gratuitos não depende de uma
            assinatura Premium.
          </p>

        </div>

      </section>

    </div>
  );
}
