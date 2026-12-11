
import { z } from "zod";

import { prisma } from "../lib/prisma";

import {
  SUBSCRIPTION_CONFIG,
  type SubscriptionPlan,
  type SubscriptionFeature,
} from "../config/subscriptionConfig";

import type { Prisma } from "../generated/prisma/client";

// ==========================================
// 1. VALIDAÇÃO
// ==========================================

const userIdSchema = z.uuid();

// ==========================================
// 2. CAMPOS CONSULTADOS
// ==========================================

const subscriptionSelect = {
  plan: true,
  status: true,
  currentPeriodStart: true,
  currentPeriodEnd: true,
  cancelAtPeriodEnd: true,
  canceledAt: true,
} as const;

// ==========================================
// 3. TIPAGEM
// ==========================================

interface SubscriptionData {
  plan: SubscriptionPlan;

  status:
    | "ACTIVE"
    | "PENDING"
    | "PAST_DUE"
    | "CANCELED"
    | "EXPIRED";

  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;

  cancelAtPeriodEnd: boolean;
  canceledAt: Date | null;
}

export class SubscriptionUserNotFoundError extends Error {
  constructor() {
    super("Usuário não encontrado.");
    this.name = "SubscriptionUserNotFoundError";
  }
}

// ==========================================
// 4. VALIDAR PERÍODO PREMIUM
// ==========================================

function hasValidPremiumPeriod(
  subscription: SubscriptionData,
  now: number
): boolean {
  if (
    subscription.plan !== "PREMIUM" ||
    subscription.status !== "ACTIVE"
  ) {
    return false;
  }

  const start =
    subscription.currentPeriodStart?.getTime();

  const end =
    subscription.currentPeriodEnd?.getTime();

  if (
    typeof start !== "number" ||
    typeof end !== "number" ||
    !Number.isFinite(start) ||
    !Number.isFinite(end)
  ) {
    return false;
  }

  if (
    start <= 0 ||
    end <= start ||
    start > now ||
    end <= now
  ) {
    return false;
  }

  // Um cancelamento imediato não mantém
  // acesso aos recursos Premium.

  if (
    subscription.canceledAt !== null &&
    !subscription.cancelAtPeriodEnd
  ) {
    return false;
  }

  return true;
}

// ==========================================
// 5. DETERMINAR PLANO EFETIVO
// ==========================================

function resolveEffectivePlan(
  subscription: SubscriptionData | null
): SubscriptionPlan {
  if (!subscription) {
    return "FREE";
  }

  return hasValidPremiumPeriod(
    subscription,
    Date.now()
  )
    ? "PREMIUM"
    : "FREE";
}

// ==========================================
// 6. FORMATAR RESPOSTA
// ==========================================

function formatSubscription(
  subscription: SubscriptionData | null
) {
  const effectivePlan =
    resolveEffectivePlan(subscription);

  const planConfig =
    SUBSCRIPTION_CONFIG.plans[effectivePlan];

  return {
    plan: effectivePlan,

    registeredPlan:
      subscription?.plan ?? "FREE",

    status:
      subscription?.status ?? "ACTIVE",

    name: planConfig.name,

    isPremium: effectivePlan === "PREMIUM",

    monthlyPriceInCents:
      planConfig.monthlyPriceInCents,

    currency: SUBSCRIPTION_CONFIG.currency,

    currentPeriodStart:
      subscription?.currentPeriodStart
        ?.toISOString() ?? null,

    currentPeriodEnd:
      subscription?.currentPeriodEnd
        ?.toISOString() ?? null,

    cancelAtPeriodEnd:
      subscription?.cancelAtPeriodEnd ?? false,

    canceledAt:
      subscription?.canceledAt
        ?.toISOString() ?? null,

    features: {
      ...planConfig.features,
    },

    checkoutEnabled:
      SUBSCRIPTION_CONFIG.checkoutEnabled,
  };
}

// ==========================================
// 7. CONSULTAR ASSINATURA DO USUÁRIO
// ==========================================

export async function getUserSubscription(
  userId: string,
  db: Pick<Prisma.TransactionClient, "user"> = prisma
) {
  const validatedUserId =
    userIdSchema.parse(userId);

  const user = await db.user.findUnique({
    where: {
      id: validatedUserId,
    },

    select: {
      subscription: {
        select: subscriptionSelect,
      },
    },
  });

  if (!user) {
    throw new SubscriptionUserNotFoundError();
  }

  return formatSubscription(user.subscription);
}

// ==========================================
// 8. CONSULTAR PLANO EFETIVO
// ==========================================

export async function getUserPlan(
  userId: string,
  db: Pick<Prisma.TransactionClient, "user"> = prisma
): Promise<SubscriptionPlan> {
  const subscription =
    await getUserSubscription(userId, db);

  return subscription.plan;
}

// ==========================================
// 9. VERIFICAR ACESSO PREMIUM
// ==========================================

export async function isPremiumUser(
  userId: string
): Promise<boolean> {
  const plan = await getUserPlan(userId);

  return plan === "PREMIUM";
}

// ==========================================
// 10. VERIFICAR PERMISSÃO POR FUNCIONALIDADE
// ==========================================

export async function hasFeatureAccess(
  userId: string,
  feature: SubscriptionFeature
): Promise<boolean> {
  const subscription =
    await getUserSubscription(userId);

  return subscription.features[feature] === true;
}
