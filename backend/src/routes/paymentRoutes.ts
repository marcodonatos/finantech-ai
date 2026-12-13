
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

import {
  authMiddleware,
  type AuthRequest,
} from "../middlewares/authMiddleware";

import {
  termsMiddleware,
} from "../middlewares/termsMiddleware";

import {
  getPaymentStatus,
  createCheckoutSession,
  PaymentServiceError,
} from "../services/paymentService";

import {
  SubscriptionUserNotFoundError,
} from "../services/subscriptionService";

const router = Router();

// ==========================================
// 1. VALIDAÇÕES
// ==========================================

const userIdSchema = z.uuid();

const checkoutBodySchema = z.object({}).strict();

// ==========================================
// 2. PROTEÇÃO DAS ROTAS
// ==========================================

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");

  next();
});

router.use(authMiddleware);

// ==========================================
// 3. LIMITE DE SOLICITAÇÕES
// ==========================================

const checkoutRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 5,

  standardHeaders: "draft-8",

  legacyHeaders: false,

  identifier: "payment-checkout",

  keyGenerator: (req) => {
    const userId =
      (req as AuthRequest).userId;

    return `checkout:${userId ?? "unknown"}`;
  },

  handler: (_req, res) => {
    res.status(429).json({
      code: "CHECKOUT_RATE_LIMIT",

      message:
        "Muitas solicitações de pagamento. Tente novamente mais tarde.",
    });
  },
});

// ==========================================
// 4. CONSULTAR DISPONIBILIDADE
// ==========================================

router.get("/status", (_req, res) => {
  res.status(200).json(
    getPaymentStatus()
  );
});

// ==========================================
// 5. CRIAR SESSÃO DE CHECKOUT
// ==========================================

router.post(
  "/checkout",

  termsMiddleware,

  checkoutRateLimiter,

  async (req: AuthRequest, res) => {
    const userIdResult =
      userIdSchema.safeParse(req.userId);

    if (!userIdResult.success) {
      res.status(401).json({
        code: "SESSION_INVALID",

        message: "Sessão inválida.",
      });

      return;
    }

    const bodyResult =
      checkoutBodySchema.safeParse(
        req.body === undefined
          ? {}
          : req.body
      );

    if (!bodyResult.success) {
      res.status(400).json({
        code: "INVALID_CHECKOUT_REQUEST",

        message:
          "Solicitação de pagamento inválida.",
      });

      return;
    }

    try {
      const checkout =
        await createCheckoutSession(
          userIdResult.data
        );

      if (
        res.destroyed ||
        res.writableEnded ||
        res.headersSent
      ) {
        return;
      }

      res.status(
        checkout.reused ? 200 : 201
      ).json(checkout);

    } catch (error) {
      if (
        res.destroyed ||
        res.writableEnded ||
        res.headersSent
      ) {
        return;
      }

      if (
        error instanceof PaymentServiceError
      ) {
        res.status(error.status).json({
          code: error.code,

          message: error.message,
        });

        return;
      }

      if (
        error instanceof
          SubscriptionUserNotFoundError
      ) {
        res.status(401).json({
          code: "SESSION_INVALID",

          message: "Sessão inválida.",
        });

        return;
      }

      console.error(
        "[Pagamentos] Falha ao criar checkout.",
        {
          name:
            error instanceof Error
              ? error.name
              : "UnknownError",
        }
      );

      res.status(503).json({
        code: "PAYMENT_SERVICE_UNAVAILABLE",

        message:
          "O serviço de pagamentos está temporariamente indisponível.",
      });
    }
  }
);

export default router;
