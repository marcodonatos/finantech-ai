
import { randomUUID } from "node:crypto";
import { z } from "zod";

import { prisma } from "../lib/prisma";
import { getStripe } from "../lib/stripe";
import { getStripeConfig } from "../config/stripeConfig";

import {
  SubscriptionUserNotFoundError,
} from "./subscriptionService";

import {
  reconcileCheckoutAttempt,
  CheckoutReconciliationError,
} from "./checkoutReconciliationService";

// ==========================================
// 1. CONFIGURAÇÕES
// ==========================================

const userIdSchema = z.uuid();

const CHECKOUT_DURATION_MS = 60 * 60 * 1000;

const MINIMUM_CHECKOUT_TIME_MS = 31 * 60 * 1000;

// ==========================================
// 2. ERROS DO SERVIÇO
// ==========================================

export class PaymentServiceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number = 400
  ) {
    super(message);

    this.name = "PaymentServiceError";
  }
}

// ==========================================
// 3. DISPONIBILIDADE
// ==========================================

export function getPaymentStatus() {
  return {
    checkoutEnabled: false,
    mode: "test",
    provider: "stripe",
    currency: "BRL",
  };
}

// ==========================================
// 4. URL DO FRONTEND
// ==========================================

function getCheckoutFrontendUrl(): string {
  const value =
    process.env.FRONTEND_URL?.trim();

  if (!value) {
    throw new PaymentServiceError(
      "PAYMENT_CONFIGURATION_ERROR",
      "Configuração de pagamentos indisponível.",
      503
    );
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new PaymentServiceError(
      "PAYMENT_CONFIGURATION_ERROR",
      "Configuração de pagamentos indisponível.",
      503
    );
  }

  const isLocalhost =
    url.hostname === "localhost" ||
    url.hostname === "127.0.0.1";

  const validProtocol =
    url.protocol === "https:" ||
    (
      process.env.NODE_ENV !== "production" &&
      isLocalhost &&
      url.protocol === "http:"
    );

  if (
    !validProtocol ||
    url.username ||
    url.password ||
    value !== url.origin
  ) {
    throw new PaymentServiceError(
      "PAYMENT_CONFIGURATION_ERROR",
      "URL de retorno inválida.",
      503
    );
  }

  return url.origin;
}

// ==========================================
// 5. VALIDAR PREÇO NO STRIPE
// ==========================================

async function validateStripePrice() {
  const config = getStripeConfig();

  const stripe = getStripe();

  const price = await stripe.prices.retrieve(
    config.priceId
  );

  const validPrice =
    price.active &&
    !price.livemode &&
    price.type === "recurring" &&
    price.billing_scheme === "per_unit" &&
    price.currency ===
      config.currency.toLowerCase() &&
    price.unit_amount ===
      config.monthlyPriceInCents &&
    price.recurring?.interval === "month" &&
    price.recurring?.interval_count === 1 &&
    price.recurring?.usage_type === "licensed";

  if (!validPrice) {
    throw new PaymentServiceError(
      "PAYMENT_PRICE_INVALID",
      "O preço da assinatura está indisponível.",
      503
    );
  }

  return price;
}


// ==========================================
// RECONCILIAR CHECKOUT ANTERIOR
// ==========================================

async function reconcileExistingCheckout(
  userId: string
) {
  try {
    return await reconcileCheckoutAttempt(
      userId
    );
  } catch (error) {
    if (
      error instanceof
        CheckoutReconciliationError
    ) {
      throw new PaymentServiceError(
        error.code,
        error.message,
        error.status
      );
    }

    throw error;
  }
}

// ==========================================
// 6. RESERVAR TENTATIVA DE CHECKOUT
// ==========================================

async function reserveCheckoutAttempt(
  userId: string
) {
  const config = getStripeConfig();

  return prisma.$transaction(async (tx) => {
    // Serializa reservas para o mesmo usuário.
    const lockedUsers = await tx.$queryRaw<
      Array<{ id: string }>
    >`
      SELECT "id"
      FROM "User"
      WHERE "id" = ${userId}
      FOR UPDATE
    `;

    if (lockedUsers.length === 0) {
      throw new SubscriptionUserNotFoundError();
    }

    const user = await tx.user.findUnique({
      where: {
        id: userId,
      },

      select: {
        id: true,

        subscription: {
          select: {
            plan: true,
            status: true,
            provider: true,
            providerCustomerId: true,
            providerSubscriptionId: true,
          },
        },

        checkoutAttempt: true,
      },
    });

    if (!user) {
      throw new SubscriptionUserNotFoundError();
    }

    const subscription = user.subscription;

    // Bloqueio conservador até existir
    // reconciliação completa com o Stripe.
    if (
      subscription &&
      (
        subscription.plan === "PREMIUM" ||
        subscription.providerSubscriptionId ||
        subscription.providerCustomerId ||
        subscription.status === "PENDING" ||
        subscription.status === "PAST_DUE"
      )
    ) {
      throw new PaymentServiceError(
        "SUBSCRIPTION_REQUIRES_REVIEW",
        "Existe uma assinatura que precisa ser verificada.",
        409
      );
    }

    const existingAttempt =
      user.checkoutAttempt;

    
    if (existingAttempt) {
    if (
        existingAttempt.status === "OPEN" &&
        existingAttempt.providerSessionId
    ) {
        return existingAttempt;
    }

    const canRecover =
        existingAttempt.status === "CREATING" &&
        existingAttempt.provider === "stripe" &&
        existingAttempt.providerSessionId === null &&
        existingAttempt.providerCustomerId === null &&
        existingAttempt.completedAt === null &&
        Boolean(existingAttempt.idempotencyKey) &&
        existingAttempt.providerPriceId ===
        config.priceId &&
        existingAttempt.amountInCents ===
        config.monthlyPriceInCents &&
        existingAttempt.currency ===
        config.currency &&
        existingAttempt.expiresAt !== null &&
        existingAttempt.expiresAt.getTime() -
        Date.now() >= MINIMUM_CHECKOUT_TIME_MS;

    if (canRecover) {
        return existingAttempt;
    }

    throw new PaymentServiceError(
        "CHECKOUT_REQUIRES_RECONCILIATION",
        "Existe uma tentativa de pagamento pendente de verificação.",
        409
    );
    }


    const attemptId = randomUUID();

    return tx.checkoutAttempt.create({
      data: {
        id: attemptId,

        userId,

        provider: "stripe",

        status: "CREATING",

        idempotencyKey:
          `finantech-checkout-${attemptId}`,

        providerPriceId: config.priceId,

        amountInCents:
          config.monthlyPriceInCents,

        currency: config.currency,

        expiresAt: new Date(
          Date.now() + CHECKOUT_DURATION_MS
        ),
      },
    });
  }, {
    maxWait: 5_000,
    timeout: 10_000,
  });
}

// ==========================================
// 7. CRIAR SESSÃO DE CHECKOUT
// ==========================================

export async function createCheckoutSession(
  rawUserId: string
) {
  const userId =
    userIdSchema.parse(rawUserId);

  if (
    process.env.STRIPE_CHECKOUT_ENABLED !== "true"
  ) {
    throw new PaymentServiceError(
      "CHECKOUT_DISABLED",
      "Os pagamentos ainda não estão disponíveis.",
      503
    );
  }

  const config = getStripeConfig();

  // Bloqueio temporário até implementarmos
  // webhooks, reconciliação e exclusão de conta.
  if (!getPaymentStatus().checkoutEnabled) {
    throw new PaymentServiceError(
      "CHECKOUT_DISABLED",
      "Os pagamentos ainda não estão disponíveis.",
      503
    );
  }

  const frontendUrl =
    getCheckoutFrontendUrl();

  
    await validateStripePrice();

    // Reconciliar uma tentativa anterior antes
    // de reservar uma nova sessão.

    const reconciled =
    await reconcileExistingCheckout(userId);

    if (reconciled?.status === "COMPLETED") {
    throw new PaymentServiceError(
        "CHECKOUT_ALREADY_COMPLETED",
        "Checkout concluído. Aguarde a sincronização da assinatura.",
        409
    );
    }

    if (reconciled?.status === "EXPIRED") {
    throw new PaymentServiceError(
        "CHECKOUT_EXPIRED",
        "A sessão anterior expirou.",
        409
    );
    }

    const stripe = getStripe();

    const attempt =
    await reserveCheckoutAttempt(userId);


  // ========================================
  // 8. REUTILIZAR SESSÃO EXISTENTE
  // ========================================

  if (
    attempt.status === "OPEN" &&
    attempt.providerSessionId
  ) {
    const existingSession =
      await stripe.checkout.sessions.retrieve(
        attempt.providerSessionId
      );

    if (
      existingSession.status === "open" &&
      existingSession.url &&
      !existingSession.livemode &&
      existingSession.mode === "subscription" &&
      existingSession.client_reference_id === userId &&
      existingSession.metadata?.checkoutAttemptId ===
        attempt.id &&
      existingSession.expires_at * 1000 > Date.now()
    ) {
      return {
        sessionId: existingSession.id,

        checkoutUrl: existingSession.url,

        expiresAt: new Date(
          existingSession.expires_at * 1000
        ).toISOString(),

        reused: true,
      };
    }

    throw new PaymentServiceError(
      "CHECKOUT_REQUIRES_RECONCILIATION",
      "A sessão anterior precisa ser verificada.",
      409
    );
  }

  // ========================================
  // 9. VALIDAR RESERVA
  // ========================================

  if (
    attempt.providerPriceId !== config.priceId ||
    attempt.amountInCents !==
      config.monthlyPriceInCents ||
    attempt.currency !== config.currency ||
    !attempt.expiresAt ||
    attempt.expiresAt.getTime() - Date.now() <
      MINIMUM_CHECKOUT_TIME_MS
  ) {
    throw new PaymentServiceError(
      "CHECKOUT_REQUIRES_RECONCILIATION",
      "A tentativa de pagamento precisa ser verificada.",
      409
    );
  }

  // ========================================
  // 10. CRIAR SESSÃO NO STRIPE
  // ========================================

  const session =
    await stripe.checkout.sessions.create(
      {
        mode: "subscription",

        line_items: [
        {
            price: attempt.providerPriceId,
            quantity: 1,
        },
    ],

        client_reference_id: userId,

        success_url:
          `${frontendUrl}/?checkout=success`,

        cancel_url:
          `${frontendUrl}/?checkout=canceled`,

        expires_at: Math.floor(
          attempt.expiresAt.getTime() / 1000
        ),

        metadata: {
          userId,
          checkoutAttemptId: attempt.id,
          plan: "PREMIUM",
        },

        subscription_data: {
          metadata: {
            userId,
            checkoutAttemptId: attempt.id,
            plan: "PREMIUM",
          },
        },

        allow_promotion_codes: false,
      },

      {
        idempotencyKey:
          attempt.idempotencyKey,
      }
    );

  if (
    !session.url ||
    session.livemode ||
    session.status !== "open" ||
    session.mode !== "subscription" ||
    session.client_reference_id !== userId ||
    session.metadata?.checkoutAttemptId !== attempt.id
  ) {
    throw new PaymentServiceError(
      "CHECKOUT_REQUIRES_RECONCILIATION",
      "Não foi possível confirmar a sessão de pagamento.",
      503
    );
  }

  // ========================================
  // 11. PERSISTIR SESSÃO
  // ========================================

  const updated =
    await prisma.checkoutAttempt.updateMany({
      where: {
        id: attempt.id,

        userId,

        status: "CREATING",

        idempotencyKey:
          attempt.idempotencyKey,
      },

      data: {
        status: "OPEN",

        providerSessionId: session.id,

        providerCustomerId:
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id ?? null,

        expiresAt: new Date(
          session.expires_at * 1000
        ),
      },
    });

  if (updated.count !== 1) {
    throw new PaymentServiceError(
      "CHECKOUT_REQUIRES_RECONCILIATION",
      "Não foi possível confirmar a reserva de pagamento.",
      503
    );
  }

  // ========================================
  // 12. RETORNAR CHECKOUT
  // ========================================

  return {
    sessionId: session.id,

    checkoutUrl: session.url,

    expiresAt: new Date(
      session.expires_at * 1000
    ).toISOString(),

    reused: false,
  };
}
