
import { z } from "zod";

const stripeEnvironmentSchema = z.object({
  STRIPE_SECRET_KEY: z.string()
    .trim()
    .regex(/^sk_test_[A-Za-z0-9]+$/),

  STRIPE_PRICE_ID: z.string()
    .trim()
    .regex(/^price_[A-Za-z0-9]+$/),

  STRIPE_WEBHOOK_SECRET: z.string()
    .trim()
    .regex(/^whsec_[A-Za-z0-9]+$/)
    .optional(),

  STRIPE_CHECKOUT_ENABLED: z.enum([
    "true",
    "false",
  ]).default("false"),
});

import {
  SUBSCRIPTION_CONFIG,
} from "./subscriptionConfig";

export function getStripeConfig() {
  const result = stripeEnvironmentSchema.safeParse({
    STRIPE_SECRET_KEY:
      process.env.STRIPE_SECRET_KEY,

    STRIPE_PRICE_ID:
      process.env.STRIPE_PRICE_ID,

    STRIPE_WEBHOOK_SECRET:
      process.env.STRIPE_WEBHOOK_SECRET?.trim()
      || undefined,

    STRIPE_CHECKOUT_ENABLED:
      process.env.STRIPE_CHECKOUT_ENABLED,
  });

  if (!result.success) {
    throw new Error(
      "Configuração do Stripe inválida ou incompleta."
    );
  }

  const config = result.data;

  const checkoutEnabled =
    config.STRIPE_CHECKOUT_ENABLED === "true";

  if (
    checkoutEnabled &&
    !config.STRIPE_WEBHOOK_SECRET
  ) {
    throw new Error(
      "O webhook deve ser configurado antes do checkout."
    );
  }

  return {
    secretKey: config.STRIPE_SECRET_KEY,
    priceId: config.STRIPE_PRICE_ID,
    webhookSecret: config.STRIPE_WEBHOOK_SECRET,
    checkoutEnabled,
    currency: SUBSCRIPTION_CONFIG.currency,
    monthlyPriceInCents:
    SUBSCRIPTION_CONFIG.plans.PREMIUM
    .monthlyPriceInCents,
    mode: "test",
  } as const;
}
