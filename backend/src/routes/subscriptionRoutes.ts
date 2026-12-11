
import { Router } from "express";
import { z } from "zod";

import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

import {
  getUserSubscription,
  SubscriptionUserNotFoundError,
} from "../services/subscriptionService";

import {
  SUBSCRIPTION_CONFIG,
} from "../config/subscriptionConfig";

const router = Router();

// ==========================================
// 1. VALIDAÇÃO
// ==========================================

const userIdSchema = z.uuid();

// ==========================================
// 2. SEGURANÇA DAS ROTAS
// ==========================================

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  next();
});

router.use(authMiddleware);

// ==========================================
// 3. CONSULTAR ASSINATURA ATUAL
// GET /api/subscription
// ==========================================

router.get("/", async (req: AuthRequest, res) => {
  const parsedUserId =
    userIdSchema.safeParse(req.userId);

  if (!parsedUserId.success) {
    res.status(401).json({
      message: "Usuário não autenticado.",
    });

    return;
  }

  try {
    const subscription =
      await getUserSubscription(
        parsedUserId.data
      );

    if (
      res.destroyed ||
      res.writableEnded ||
      res.headersSent
    ) {
      return;
    }

    res.status(200).json(subscription);

  } catch (error) {
    if (
      res.destroyed ||
      res.writableEnded ||
      res.headersSent
    ) {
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
      "Falha ao consultar assinatura:",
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
        "Não foi possível consultar sua assinatura. Tente novamente mais tarde.",
    });
  }
});

// ==========================================
// 4. CONSULTAR PLANOS DISPONÍVEIS
// GET /api/subscription/plans
// ==========================================

router.get("/plans", (_req, res) => {
  res.status(200).json({
    currency: SUBSCRIPTION_CONFIG.currency,

    checkoutEnabled:
      SUBSCRIPTION_CONFIG.checkoutEnabled,

    plans: Object.values(
      SUBSCRIPTION_CONFIG.plans
    ).map((plan) => ({
      id: plan.id,

      name: plan.name,

      monthlyPriceInCents:
        plan.monthlyPriceInCents,

      features: plan.features,

      available: plan.id === "FREE",
    })),
  });
});

export default router;
