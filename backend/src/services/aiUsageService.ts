
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { prisma } from "../lib/prisma";

import type { Prisma } from "../generated/prisma/client";

import { ASSISTANT_CONFIG } from "../config/assistantConfig";

import {
  SUBSCRIPTION_CONFIG,
  type SubscriptionPlan,
} from "../config/subscriptionConfig";

import { getUserPlan } from "./subscriptionService";

// ==========================================
// 1. CONFIGURAÇÕES E TIPAGEM
// ==========================================

const userIdSchema = z.uuid();

const TIME_ZONE = "America/Sao_Paulo";

type UsagePeriod = "DAILY" | "MONTHLY";

type UsageLimitCode =
  | "AI_DAILY_LIMIT_REACHED"
  | "AI_MONTHLY_LIMIT_REACHED"
  | "AI_GLOBAL_DAILY_LIMIT_REACHED"
  | "AI_GLOBAL_MONTHLY_LIMIT_REACHED";

interface UsageCounter {
  used: number;
  limit: number;
  remaining: number;
}

interface AIUsageSummary {
  plan: SubscriptionPlan;
  timezone: string;
  daily: UsageCounter;
  monthly: UsageCounter;
}

export class AIUsageLimitError extends Error {
  constructor(
    public readonly code: UsageLimitCode,
    message: string
  ) {
    super(message);
    this.name = "AIUsageLimitError";
  }
}

// ==========================================
// 2. IDENTIFICAR PERÍODOS DE CONSUMO
// ==========================================

function getUsagePeriods(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find(
    (part) => part.type === "year"
  )?.value;

  const month = parts.find(
    (part) => part.type === "month"
  )?.value;

  const day = parts.find(
    (part) => part.type === "day"
  )?.value;

  if (!year || !month || !day) {
    throw new Error(
      "Não foi possível determinar o período de consumo."
    );
  }

  return {
    daily: new Date(
      `${year}-${month}-${day}T00:00:00.000Z`
    ),

    monthly: new Date(
      `${year}-${month}-01T00:00:00.000Z`
    ),
  };
}

// ==========================================
// 3. FORMATAR CONTADORES
// ==========================================

function formatCounter(
  used: number,
  limit: number
): UsageCounter {
  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
  };
}

// ==========================================
// 4. CONSULTAR CONSUMO INDIVIDUAL
// ==========================================

export async function getAIUsage(
  userId: string
): Promise<AIUsageSummary> {
  const validatedUserId =
    userIdSchema.parse(userId);

  return prisma.$transaction(async (tx) => {
    const plan = await getUserPlan(
      validatedUserId,
      tx
    );

    const limits =
      SUBSCRIPTION_CONFIG.plans[plan].aiLimits;

    const periods = getUsagePeriods();

    const daily = await tx.aIUsage.findUnique({
      where: {
        userId_period_periodStart: {
          userId: validatedUserId,
          period: "DAILY",
          periodStart: periods.daily,
        },
      },
      select: {
        requests: true,
      },
    });

    const monthly = await tx.aIUsage.findUnique({
      where: {
        userId_period_periodStart: {
          userId: validatedUserId,
          period: "MONTHLY",
          periodStart: periods.monthly,
        },
      },
      select: {
        requests: true,
      },
    });

    return {
      plan,
      timezone: TIME_ZONE,

      daily: formatCounter(
        daily?.requests ?? 0,
        limits.requestsPerDay
      ),

      monthly: formatCounter(
        monthly?.requests ?? 0,
        limits.requestsPerMonth
      ),
    };
  });
}

// ==========================================
// 5. RESERVAR CONSUMO INDIVIDUAL
// ==========================================

async function incrementUserUsage(
  tx: Prisma.TransactionClient,
  userId: string,
  period: UsagePeriod,
  periodStart: Date,
  limit: number
): Promise<number | null> {
  if (!Number.isSafeInteger(limit) || limit <= 0) {
    throw new Error("Limite individual inválido.");
  }

  const rows = await tx.$queryRaw<
    Array<{ requests: number }>
  >`
    INSERT INTO "AIUsage" (
      "id",
      "userId",
      "period",
      "periodStart",
      "requests",
      "createdAt",
      "updatedAt"
    )
    VALUES (
      ${randomUUID()},
      ${userId},
      CAST(${period} AS "AIUsagePeriod"),
      CAST(${periodStart.toISOString().slice(0, 10)} AS DATE),
      1,
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    )
    ON CONFLICT ("userId", "period", "periodStart")
    DO UPDATE SET
      "requests" = "AIUsage"."requests" + 1,
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE "AIUsage"."requests" < ${limit}
    RETURNING "requests"
  `;

  return rows[0]?.requests ?? null;
}

// ==========================================
// 6. RESERVAR CONSUMO GLOBAL
// ==========================================

async function incrementGlobalUsage(
  tx: Prisma.TransactionClient,
  period: UsagePeriod,
  periodStart: Date,
  limit: number
): Promise<number | null> {
  if (!Number.isSafeInteger(limit) || limit <= 0) {
    throw new Error("Limite global inválido.");
  }

  const rows = await tx.$queryRaw<
    Array<{ requests: number }>
  >`
    INSERT INTO "AIGlobalUsage" (
      "id",
      "period",
      "periodStart",
      "requests",
      "createdAt",
      "updatedAt"
    )
    VALUES (
      ${randomUUID()},
      CAST(${period} AS "AIUsagePeriod"),
      CAST(${periodStart.toISOString().slice(0, 10)} AS DATE),
      1,
      CURRENT_TIMESTAMP,
      CURRENT_TIMESTAMP
    )
    ON CONFLICT ("period", "periodStart")
    DO UPDATE SET
      "requests" = "AIGlobalUsage"."requests" + 1,
      "updatedAt" = CURRENT_TIMESTAMP
    WHERE "AIGlobalUsage"."requests" < ${limit}
    RETURNING "requests"
  `;

  return rows[0]?.requests ?? null;
}

// ==========================================
// 7. RESERVA ATÔMICA DE CONSUMO
// ==========================================

export async function reserveAIUsage(
  userId: string
): Promise<AIUsageSummary> {
  const validatedUserId =
    userIdSchema.parse(userId);

  return prisma.$transaction(
    async (tx) => {
      const plan = await getUserPlan(
        validatedUserId,
        tx
      );

      const limits =
        SUBSCRIPTION_CONFIG.plans[plan].aiLimits;

      const periods = getUsagePeriods();

      // 1. Limite diário individual.

      const daily = await incrementUserUsage(
        tx,
        validatedUserId,
        "DAILY",
        periods.daily,
        limits.requestsPerDay
      );

      if (daily === null) {
        throw new AIUsageLimitError(
          "AI_DAILY_LIMIT_REACHED",
          "Você atingiu seu limite diário de perguntas."
        );
      }

      // 2. Limite mensal individual.

      const monthly = await incrementUserUsage(
        tx,
        validatedUserId,
        "MONTHLY",
        periods.monthly,
        limits.requestsPerMonth
      );

      if (monthly === null) {
        throw new AIUsageLimitError(
          "AI_MONTHLY_LIMIT_REACHED",
          "Você atingiu seu limite mensal de perguntas."
        );
      }

      // 3. Limite diário global.

      const globalDaily = await incrementGlobalUsage(
        tx,
        "DAILY",
        periods.daily,
        ASSISTANT_CONFIG.globalRequestsPerDay
      );

      if (globalDaily === null) {
        throw new AIUsageLimitError(
          "AI_GLOBAL_DAILY_LIMIT_REACHED",
          "O limite diário do Assistente IA foi atingido."
        );
      }

      // 4. Limite mensal global.

      const globalMonthly = await incrementGlobalUsage(
        tx,
        "MONTHLY",
        periods.monthly,
        ASSISTANT_CONFIG.globalRequestsPerMonth
      );

      if (globalMonthly === null) {
        throw new AIUsageLimitError(
          "AI_GLOBAL_MONTHLY_LIMIT_REACHED",
          "O limite mensal do Assistente IA foi atingido."
        );
      }

      return {
        plan,
        timezone: TIME_ZONE,

        daily: formatCounter(
          daily,
          limits.requestsPerDay
        ),

        monthly: formatCounter(
          monthly,
          limits.requestsPerMonth
        ),
      };
    },
    {
      maxWait: 5_000,
      timeout: 10_000,
    }
  );
}
