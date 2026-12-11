
import type {
  Response,
  NextFunction,
} from "express";

import { z } from "zod";

import type {
  AuthRequest,
} from "./authMiddleware";

import type {
  SubscriptionFeature,
} from "../config/subscriptionConfig";

import {
  getUserSubscription,
  SubscriptionUserNotFoundError,
} from "../services/subscriptionService";

// ==========================================
// 1. VALIDAÇÃO
// ==========================================

const userIdSchema = z.uuid();

function isResponseClosed(
  res: Response
): boolean {
  return (
    res.destroyed ||
    res.writableEnded ||
    res.headersSent
  );
}

// ==========================================
// 2. MIDDLEWARE BASE DE AUTORIZAÇÃO
// ==========================================

function requireSubscriptionAccess(
  feature?: SubscriptionFeature
) {
  return async function (
    req: AuthRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    if (isResponseClosed(res)) {
      return;
    }

    res.setHeader(
      "Cache-Control",
      "no-store"
    );

    const parsedUserId =
      userIdSchema.safeParse(req.userId);

    if (!parsedUserId.success) {
      res.status(401).json({
        code: "AUTHENTICATION_REQUIRED",

        message:
          "Você precisa estar autenticado.",
      });

      return;
    }

    try {
      const subscription =
        await getUserSubscription(
          parsedUserId.data
        );

      if (isResponseClosed(res)) {
        return;
      }

      const authorized =
        feature === undefined
          ? subscription.isPremium === true
          : subscription.features[feature] === true;

      if (!authorized) {
        res.status(403).json({
          code: "SUBSCRIPTION_ACCESS_DENIED",

          message:
            "Seu plano atual não permite acessar este recurso.",

          currentPlan: subscription.plan,

          ...(feature === undefined
            ? { requiredPlan: "PREMIUM" }
            : { feature }),
        });

        return;
      }

    } catch (error) {
      if (isResponseClosed(res)) {
        return;
      }

      if (
        error instanceof SubscriptionUserNotFoundError
      ) {
        res.status(401).json({
          code: "SESSION_INVALID",

          message:
            "Sessão inválida. Faça login novamente.",
        });

        return;
      }

      console.error(
        "Falha ao verificar permissões da assinatura:",
        {
          name:
            error instanceof Error
              ? error.name
              : "UnknownError",
        }
      );

      res.status(503).json({
        code: "SUBSCRIPTION_SERVICE_UNAVAILABLE",

        message:
          "Não foi possível verificar suas permissões. Tente novamente mais tarde.",
      });

      return;
    }

    if (isResponseClosed(res)) {
      return;
    }

    next();
  };
}

// ==========================================
// 3. EXIGIR PLANO PREMIUM
// ==========================================

export const requirePremium =
  requireSubscriptionAccess();

// ==========================================
// 4. EXIGIR FUNCIONALIDADE ESPECÍFICA
// ==========================================

export function requireFeature(
  feature: SubscriptionFeature
) {
  return requireSubscriptionAccess(feature);
}
