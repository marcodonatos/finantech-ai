
import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import { z } from "zod";

import { prisma } from "../lib/prisma";
import { getStripe } from "../lib/stripe";
import { getStripeConfig } from "../config/stripeConfig";

import {
  synchronizeStripeSubscription,
  getInvoiceSubscriptionId,
} from "./stripeSubscriptionService";

// ==========================================
// 1. EVENTOS SUPORTADOS
// ==========================================

const checkoutEvents = new Set([
  "checkout.session.completed",
  "checkout.session.expired",
]);

const subscriptionEvents = new Set([
  "invoice.paid",
  "invoice.payment_failed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
]);

const metadataSchema = z.object({
  userId: z.uuid(),
  checkoutAttemptId: z.uuid(),
  plan: z.literal("PREMIUM"),
});

// ==========================================
// 2. ERROS DO WEBHOOK
// ==========================================

export class StripeWebhookError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number = 400
  ) {
    super(message);

    this.name = "StripeWebhookError";
  }
}

// ==========================================
// 3. VALIDAR ASSINATURA DIGITAL
// ==========================================

export function verifyStripeWebhook(
  rawBody: Buffer,
  signature: string
): Stripe.Event {
  const config = getStripeConfig();

  if (!config.webhookSecret) {
    throw new StripeWebhookError(
      "WEBHOOK_NOT_CONFIGURED",
      "Webhook indisponível.",
      503
    );
  }

  const stripe = getStripe();

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      config.webhookSecret,
      300
    );
  } catch {
    throw new StripeWebhookError(
      "INVALID_WEBHOOK_SIGNATURE",
      "Assinatura do webhook inválida.",
      400
    );
  }

  if (event.livemode !== false) {
    throw new StripeWebhookError(
      "INVALID_WEBHOOK_MODE",
      "Ambiente de pagamento inválido.",
      400
    );
  }

  return event;
}


// ==========================================
// IDENTIFICAR ASSINATURA DO EVENTO
// ==========================================

async function resolveEventSubscriptionId(
  event: Stripe.Event
): Promise<string | null> {
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = event.data.object;

      if (
        subscription.object !== "subscription" ||
        typeof subscription.id !== "string"
      ) {
        throw new StripeWebhookError(
          "INVALID_SUBSCRIPTION_EVENT",
          "Evento de assinatura inválido.",
          400
        );
      }

      return subscription.id;
    }

    case "invoice.paid":
    case "invoice.payment_failed": {
      const eventInvoice = event.data.object;

      if (
        eventInvoice.object !== "invoice" ||
        typeof eventInvoice.id !== "string"
      ) {
        throw new StripeWebhookError(
          "INVALID_INVOICE_EVENT",
          "Evento de fatura inválido.",
          400
        );
      }

      const stripe = getStripe();

      const invoice =
        await stripe.invoices.retrieve(
          eventInvoice.id
        );

      if (invoice.livemode !== false) {
        throw new StripeWebhookError(
          "INVALID_WEBHOOK_MODE",
          "Ambiente de pagamento inválido.",
          400
        );
      }

      return getInvoiceSubscriptionId(invoice);
    }

    default:
      return null;
  }
}

// ==========================================
// 4. PROCESSAR EVENTO
// ==========================================

export async function processStripeWebhook(
  event: Stripe.Event
) {
  if (event.livemode !== false) {
    throw new StripeWebhookError(
      "INVALID_WEBHOOK_MODE",
      "Ambiente de pagamento inválido.",
      400
    );
  }

  // Eventos de assinatura serão implementados
  // na próxima etapa. Não confirmar processamento
  // enquanto a sincronização não estiver pronta.


    // ==========================================
    // SINCRONIZAR EVENTOS DE ASSINATURA
    // ==========================================

    if (subscriptionEvents.has(event.type)) {
    const subscriptionId =
        await resolveEventSubscriptionId(event);

    if (!subscriptionId) {
        // Faturas sem vínculo com uma assinatura
        // não alteram os planos dos usuários.

        return {
        received: true,
        processed: false,
        duplicate: false,
        ignored: true,
        };
    }

    return synchronizeStripeSubscription(
        subscriptionId,
        event
    );
    }


  if (!checkoutEvents.has(event.type)) {
    return {
      received: true,
      processed: false,
      duplicate: false,
      ignored: true,
    };
  }

  // ========================================
  // 5. CONSULTAR SESSÃO ATUAL NO STRIPE
  // ========================================

  const eventSession =
    event.data.object as Stripe.Checkout.Session;

  if (
    eventSession.object !== "checkout.session" ||
    typeof eventSession.id !== "string"
  ) {
    throw new StripeWebhookError(
      "INVALID_CHECKOUT_EVENT",
      "Evento de checkout inválido."
    );
  }

  const stripe = getStripe();

  const session =
    await stripe.checkout.sessions.retrieve(
      eventSession.id
    );

  const metadata =
    metadataSchema.safeParse(session.metadata);

  if (
    session.livemode !== false ||
    session.mode !== "subscription" ||
    !metadata.success ||
    session.client_reference_id !==
      metadata.data.userId
  ) {
    throw new StripeWebhookError(
      "INVALID_CHECKOUT_METADATA",
      "Não foi possível identificar o checkout."
    );
  }

  const { userId, checkoutAttemptId } =
    metadata.data;

  if (
    session.status !== "complete" &&
    session.status !== "expired"
  ) {
    throw new StripeWebhookError(
      "CHECKOUT_STATUS_UNCONFIRMED",
      "Situação do checkout não confirmada.",
      503
    );
  }

  // ========================================
  // 6. VALIDAR PRODUTO E PREÇO
  // ========================================

  const lineItems =
    await stripe.checkout.sessions.listLineItems(
      session.id,
      {
        limit: 2,
      }
    );

  const item = lineItems.data[0];

  if (
    lineItems.has_more ||
    lineItems.data.length !== 1 ||
    !item ||
    item.quantity !== 1 ||
    !item.price
  ) {
    throw new StripeWebhookError(
      "INVALID_CHECKOUT_ITEMS",
      "Itens do checkout inválidos.",
      409
    );
  }

  const priceId = item.price.id;

  const customerId =
    typeof session.customer === "string"
      ? session.customer
      : session.customer?.id ?? null;

  // ========================================
  // 7. TRANSAÇÃO E IDEMPOTÊNCIA
  // ========================================

  return prisma.$transaction(
    async (tx) => {
      // Reserva atômica do identificador do evento.
      // Se qualquer operação falhar, o registro
      // também será revertido.

      const inserted = await tx.$queryRaw<
        Array<{ id: string }>
      >`
        INSERT INTO "StripeWebhookEvent" (
          "id",
          "eventId",
          "eventType",
          "livemode",
          "providerCreatedAt",
          "processedAt"
        )
        VALUES (
          ${randomUUID()},
          ${event.id},
          ${event.type},
          ${event.livemode},
          ${new Date(event.created * 1000)},
          CURRENT_TIMESTAMP
        )
        ON CONFLICT ("eventId")
        DO NOTHING
        RETURNING "id"
      `;

      if (inserted.length === 0) {
        return {
          received: true,
          processed: true,
          duplicate: true,
          ignored: false,
        };
      }

      // Mesmo bloqueio utilizado no checkout.

      const lockedUsers = await tx.$queryRaw<
        Array<{ id: string }>
      >`
        SELECT "id"
        FROM "User"
        WHERE "id" = ${userId}
        FOR UPDATE
      `;

      if (lockedUsers.length !== 1) {
        throw new StripeWebhookError(
          "CHECKOUT_USER_NOT_FOUND",
          "Usuário do checkout não encontrado.",
          409
        );
      }

      const attempt =
        await tx.checkoutAttempt.findUnique({
          where: {
            id: checkoutAttemptId,
          },
        });

      if (
        !attempt ||
        attempt.userId !== userId ||
        attempt.provider !== "stripe" ||
        attempt.providerPriceId !== priceId ||
        item.price?.unit_amount !==
          attempt.amountInCents ||
        item.price?.currency !==
          attempt.currency.toLowerCase() ||
        (
          attempt.providerSessionId !== null &&
          attempt.providerSessionId !== session.id
        ) ||
        (
          attempt.providerCustomerId !== null &&
          attempt.providerCustomerId !== customerId
        )
      ) {
        throw new StripeWebhookError(
          "CHECKOUT_ATTEMPT_MISMATCH",
          "Tentativa de checkout incompatível.",
          409
        );
      }

      // ====================================
      // 8. PROTEGER ESTADOS TERMINAIS
      // ====================================

      const nextStatus =
        session.status === "complete"
          ? "COMPLETED"
          : "EXPIRED";

      if (
        attempt.status === "COMPLETED" ||
        attempt.status === "EXPIRED"
      ) {
        if (attempt.status !== nextStatus) {
          throw new StripeWebhookError(
            "CHECKOUT_STATE_CONFLICT",
            "Estado do checkout precisa de revisão.",
            409
          );
        }

        return {
          received: true,
          processed: true,
          duplicate: false,
          ignored: false,
        };
      }

      if (
        attempt.status !== "CREATING" &&
        attempt.status !== "OPEN"
      ) {
        throw new StripeWebhookError(
          "CHECKOUT_STATE_CONFLICT",
          "Estado do checkout precisa de revisão.",
          409
        );
      }

      // ====================================
      // 9. ATUALIZAR TENTATIVA
      // ====================================

      const updated =
        await tx.checkoutAttempt.updateMany({
          where: {
            id: checkoutAttemptId,
            userId,
            status: {
              in: ["CREATING", "OPEN"],
            },
          },

          data: {
            status: nextStatus,

            providerSessionId: session.id,

            providerCustomerId: customerId,

            expiresAt: new Date(
              session.expires_at * 1000
            ),

            completedAt:
              nextStatus === "COMPLETED"
                ? new Date()
                : null,
          },
        });

      if (updated.count !== 1) {
        throw new StripeWebhookError(
          "CHECKOUT_UPDATE_FAILED",
          "Não foi possível atualizar o checkout.",
          503
        );
      }

      // Nenhuma assinatura Premium é ativada aqui.
      // A autorização depende da sincronização
      // da assinatura e da confirmação do pagamento.

      return {
        received: true,
        processed: true,
        duplicate: false,
        ignored: false,
      };
    },
    {
      maxWait: 5_000,
      timeout: 10_000,
    }
  );
}
