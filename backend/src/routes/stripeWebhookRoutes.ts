
import { Router } from "express";

import {
  verifyStripeWebhook,
  processStripeWebhook,
  StripeWebhookError,
} from "../services/stripeWebhookService";

const router = Router();

// ==========================================
// RECEBER EVENTOS DO STRIPE
// ==========================================

router.post("/", async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  const signature =
    req.headers["stripe-signature"];

  if (
    typeof signature !== "string" ||
    signature.length === 0 ||
    signature.length > 4096
  ) {
    res.status(400).json({
      code: "WEBHOOK_SIGNATURE_REQUIRED",
      message: "Assinatura do webhook obrigatória.",
    });

    return;
  }

  if (
    !Buffer.isBuffer(req.body) ||
    req.body.length === 0
  ) {
    res.status(400).json({
      code: "INVALID_WEBHOOK_BODY",
      message: "Corpo do webhook inválido.",
    });

    return;
  }

  try {
    const event = verifyStripeWebhook(
      req.body,
      signature
    );

    const result =
      await processStripeWebhook(event);

    if (
      res.destroyed ||
      res.writableEnded ||
      res.headersSent
    ) {
      return;
    }

    res.status(200).json(result);

  } catch (error) {
    if (
      res.destroyed ||
      res.writableEnded ||
      res.headersSent
    ) {
      return;
    }

    if (error instanceof StripeWebhookError) {
      res.status(error.status).json({
        code: error.code,
        message: error.message,
      });

      return;
    }

    console.error(
      "[Stripe Webhook] Falha no processamento.",
      {
        name:
          error instanceof Error
            ? error.name
            : "UnknownError",
      }
    );

    res.status(503).json({
      code: "WEBHOOK_PROCESSING_FAILED",
      message: "Não foi possível processar o evento.",
    });
  }
});

export default router;
