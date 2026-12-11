
import {
  authenticatedFetch,
} from "./authenticatedFetch";

import {
  getSessionSnapshot,
  isCurrentSession,
  type SessionSnapshot,
} from "../utils/authSession";

import type {
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
  SubscriptionFeatures,
  SubscriptionPlansResponse,
  AvailablePlan,
} from "../types/subscription";

// ==========================================
// 1. MENSAGENS PADRONIZADAS
// ==========================================

const INVALID_RESPONSE =
  "O servidor retornou informações inválidas sobre a assinatura.";

const SESSION_EXPIRED =
  "Sua sessão expirou. Faça login novamente.";

const SESSION_CHANGED =
  "A sessão foi alterada durante a operação.";

// ==========================================
// 2. PROTEÇÃO DA SESSÃO
// ==========================================

function requireSession(): SessionSnapshot {
  const session = getSessionSnapshot();

  if (!session) {
    throw new Error(SESSION_EXPIRED);
  }

  return session;
}

function ensureActiveOperation(
  session: SessionSnapshot,
  signal?: AbortSignal
): void {
  if (!isCurrentSession(session)) {
    throw new Error(SESSION_CHANGED);
  }

  signal?.throwIfAborted();
}

// ==========================================
// 3. VALIDAÇÕES AUXILIARES
// ==========================================

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function isValidPlan(
  value: unknown
): value is SubscriptionPlan {
  return (
    value === "FREE" ||
    value === "PREMIUM"
  );
}

function isValidStatus(
  value: unknown
): value is SubscriptionStatus {
  return (
    value === "ACTIVE" ||
    value === "PENDING" ||
    value === "PAST_DUE" ||
    value === "CANCELED" ||
    value === "EXPIRED"
  );
}

function isValidPrice(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
  );
}

function isValidDate(
  value: unknown
): value is string | null {
  if (value === null) {
    return true;
  }

  if (typeof value !== "string") {
    return false;
  }

  const timestamp = Date.parse(value);

  return (
    Number.isFinite(timestamp) &&
    timestamp > 0 &&
    new Date(timestamp).toISOString() === value
  );
}

// ==========================================
// 4. VALIDAR PERMISSÕES
// ==========================================

function validateFeatures(
  value: unknown
): SubscriptionFeatures {
  if (!isRecord(value)) {
    throw new Error(INVALID_RESPONSE);
  }

  const keys = [
    "financialDashboard",
    "transactions",
    "budgets",
    "goals",
    "investments",
    "marketIndicators",
    "financialAlerts",
    "dataExport",
    "aiAssistant",
    "advancedReports",
    "advancedInsights",
    "advancedPlanning",
    "prioritySupport",
  ] as const;

  const features = {} as SubscriptionFeatures;

  for (const key of keys) {
    const feature = value[key];

    if (typeof feature !== "boolean") {
      throw new Error(INVALID_RESPONSE);
    }

    features[key] = feature;
  }

  return features;
}

// ==========================================
// 5. VALIDAR ASSINATURA
// ==========================================

function validateSubscription(
  value: unknown
): Subscription {
  if (!isRecord(value)) {
    throw new Error(INVALID_RESPONSE);
  }

  if (
    !isValidPlan(value.plan) ||
    !isValidPlan(value.registeredPlan) ||
    !isValidStatus(value.status) ||

    typeof value.name !== "string" ||
    !value.name.trim() ||

    typeof value.isPremium !== "boolean" ||

    !isValidPrice(value.monthlyPriceInCents) ||

    value.currency !== "BRL" ||

    !isValidDate(value.currentPeriodStart) ||
    !isValidDate(value.currentPeriodEnd) ||
    !isValidDate(value.canceledAt) ||

    typeof value.cancelAtPeriodEnd !== "boolean" ||
    typeof value.checkoutEnabled !== "boolean"
  ) {
    throw new Error(INVALID_RESPONSE);
  }

  if (
    value.isPremium !==
    (value.plan === "PREMIUM")
  ) {
    throw new Error(INVALID_RESPONSE);
  }

  if (
    value.plan === "PREMIUM" &&
    (
      value.registeredPlan !== "PREMIUM" ||
      value.status !== "ACTIVE" ||
      value.currentPeriodStart === null ||
      value.currentPeriodEnd === null ||

      Date.parse(value.currentPeriodEnd) <=
        Date.parse(value.currentPeriodStart) ||

      (
        value.canceledAt !== null &&
        !value.cancelAtPeriodEnd
      )
    )
  ) {
    throw new Error(INVALID_RESPONSE);
  }

  if (
    value.plan === "FREE" &&
    value.monthlyPriceInCents !== 0
  ) {
    throw new Error(INVALID_RESPONSE);
  }

  return {
    plan: value.plan,
    registeredPlan: value.registeredPlan,
    status: value.status,
    name: value.name,
    isPremium: value.isPremium,

    monthlyPriceInCents:
      value.monthlyPriceInCents,

    currency: value.currency,

    currentPeriodStart:
      value.currentPeriodStart,

    currentPeriodEnd:
      value.currentPeriodEnd,

    cancelAtPeriodEnd:
      value.cancelAtPeriodEnd,

    canceledAt: value.canceledAt,

    features:
      validateFeatures(value.features),

    checkoutEnabled:
      value.checkoutEnabled,
  };
}

// ==========================================
// 6. VALIDAR PLANOS DISPONÍVEIS
// ==========================================

function validateAvailablePlan(
  value: unknown
): AvailablePlan {
  if (!isRecord(value)) {
    throw new Error(INVALID_RESPONSE);
  }

  if (
    !isValidPlan(value.id) ||

    typeof value.name !== "string" ||
    !value.name.trim() ||

    !isValidPrice(value.monthlyPriceInCents) ||

    typeof value.available !== "boolean"
  ) {
    throw new Error(INVALID_RESPONSE);
  }

  return {
    id: value.id,
    name: value.name,

    monthlyPriceInCents:
      value.monthlyPriceInCents,

    features:
      validateFeatures(value.features),

    available: value.available,
  };
}

function validatePlansResponse(
  value: unknown
): SubscriptionPlansResponse {
  if (
    !isRecord(value) ||
    value.currency !== "BRL" ||
    typeof value.checkoutEnabled !== "boolean" ||
    !Array.isArray(value.plans) ||
    value.plans.length !== 2
  ) {
    throw new Error(INVALID_RESPONSE);
  }

  const plans = value.plans.map(
    validateAvailablePlan
  );

  const uniquePlans = new Set(
    plans.map((plan) => plan.id)
  );

  if (
    uniquePlans.size !== 2 ||
    !uniquePlans.has("FREE") ||
    !uniquePlans.has("PREMIUM")
  ) {
    throw new Error(INVALID_RESPONSE);
  }

  return {
    currency: value.currency,
    checkoutEnabled: value.checkoutEnabled,
    plans,
  };
}

// ==========================================
// 7. TRATAMENTO DE ERROS HTTP
// ==========================================

function getHTTPError(
  status: number
): Error {
  switch (status) {
    case 401:
      return new Error(SESSION_EXPIRED);

    case 403:
      return new Error(
        "Você não possui autorização para esta operação."
      );

    case 408:
    case 504:
      return new DOMException(
        "O servidor demorou para responder. Tente novamente.",
        "TimeoutError"
      );

    case 429:
      return new Error(
        "Muitas solicitações. Aguarde alguns minutos."
      );

    case 500:
    case 502:
    case 503:
      return new Error(
        "O serviço de assinaturas está temporariamente indisponível."
      );

    default:
      return new Error(
        "Não foi possível consultar a assinatura."
      );
  }
}

// ==========================================
// 8. COMUNICAÇÃO COM A API
// ==========================================

async function subscriptionRequest<T>(
  endpoint: string,
  validator: (value: unknown) => T,
  signal?: AbortSignal
): Promise<T> {
  const session = requireSession();

  ensureActiveOperation(session, signal);

  const response = await authenticatedFetch(
    endpoint,
    {
      method: "GET",

      ...(signal !== undefined
        ? { signal }
        : {}),
    }
  );

  try {
    ensureActiveOperation(session, signal);
  } catch (error) {
    void response.body?.cancel().catch(
      () => undefined
    );

    throw error;
  }

  if (!response.ok) {
    void response.body?.cancel().catch(
      () => undefined
    );

    throw getHTTPError(response.status);
  }

  let data: unknown;

  try {
    data = await response.json();
  } catch (error) {
    ensureActiveOperation(session, signal);

    if (
      error instanceof Error &&
      (
        error.name === "AbortError" ||
        error.name === "TimeoutError"
      )
    ) {
      throw error;
    }

    throw new Error(INVALID_RESPONSE);
  }

  ensureActiveOperation(session, signal);

  const result = validator(data);

  ensureActiveOperation(session, signal);

  return result;
}

// ==========================================
// 9. CONSULTAR ASSINATURA
// ==========================================

export async function getSubscription(
  signal?: AbortSignal
): Promise<Subscription> {
  return subscriptionRequest(
    "/subscription",
    validateSubscription,
    signal
  );
}

// ==========================================
// 10. CONSULTAR PLANOS
// ==========================================

export async function getSubscriptionPlans(
  signal?: AbortSignal
): Promise<SubscriptionPlansResponse> {
  return subscriptionRequest(
    "/subscription/plans",
    validatePlansResponse,
    signal
  );
}
