
import type { ReactNode } from "react";

import {
  Crown,
  Lock,
} from "lucide-react";

import {
  useSubscription,
} from "../../hooks/useSubscription";

import type {
  SubscriptionFeature,
} from "../../types/subscription";

interface PremiumFeatureProps {
  feature: SubscriptionFeature;
  title: string;
  description: string;
  children: ReactNode;

  // A funcionalidade precisa estar implementada
  // e liberada antes de ser exibida.
  available?: boolean;

  onViewPlans?: () => void;
}

export default function PremiumFeature({
  feature,
  title,
  description,
  children,
  available = false,
  onViewPlans,
}: PremiumFeatureProps) {
  const {
    hasFeature,
    loading,
    error,
  } = useSubscription();

  if (
    available &&
    !loading &&
    !error &&
    hasFeature(feature)
  ) {
    return <>{children}</>;
  }

  return (
    <section className="rounded-2xl border border-blue-100 bg-white p-6 text-center shadow-sm">

      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        <Crown size={28} />
      </div>

      <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">

        <Lock size={12} />

        Recurso Premium

      </span>

      <h3 className="mt-4 text-lg font-bold text-slate-900">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
        {description}
      </p>

      <p className="mt-4 text-sm font-medium text-slate-600">
        {!available
          ? "Disponível futuramente."
          : loading
            ? "Verificando suas permissões..."
            : error
              ? "Não foi possível verificar seu acesso."
              : "Seu plano atual não inclui este recurso."}
      </p>

      {onViewPlans && (
        <button
          type="button"
          onClick={onViewPlans}
          className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
        >
          Conhecer planos
        </button>
      )}

    </section>
  );
}
