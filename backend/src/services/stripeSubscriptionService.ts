
import type Stripe from "stripe";
import { z } from "zod";

import { getStripe } from "../lib/stripe";
import { getStripeConfig } from "../config/stripeConfig";

import { prisma } from "../lib/prisma";
import type { Prisma } from "../generated/prisma/client";

export type LocalSubscriptionStatus =
  | "ACTIVE"
  | "PENDING"
  | "PAST_DUE"
  | "CANCELED"
  | "EXPIRED";

// ==========================================
// 1. MAPEAMENTO DOS STATUS
// ==========================================

export function resolveStripeSubscriptionStatus(
  status: Stripe.Subscription["status"],
  hasConfirmedPayment: boolean
): LocalSubscriptionStatus {
  switch (status) {
    case "active":
      return hasConfirmedPayment
        ? "ACTIVE"
        : "PENDING";

    case "trialing":
    case "incomplete":
    case "paused":
      return "PENDING";

    case "past_due":
    case "unpaid":
      return "PAST_DUE";

    case "canceled":
      return "CANCELED";

    case "incomplete_expired":
      return "EXPIRED";

    default:
      return "PENDING";
  }
}

// ==========================================
// 2. VALIDAR PERÍODO DA ASSINATURA
// ==========================================

export function getStripeSubscriptionPeriod(
  subscription: Stripe.Subscription
) {
  if (
    subscription.items.has_more ||
    subscription.items.data.length !== 1
  ) {
    throw new Error(
      "Quantidade de itens da assinatura inválida."
    );
  }

  const item = subscription.items.data[0];

  const start = item.current_period_start;
  const end = item.current_period_end;

  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start <= 0 ||
    end <= start
  ) {
    throw new Error(
      "Período da assinatura inválido."
    );
  }

  const currentPeriodStart =
    new Date(start * 1000);

  const currentPeriodEnd =
    new Date(end * 1000);

  if (
    !Number.isFinite(currentPeriodStart.getTime()) ||
    !Number.isFinite(currentPeriodEnd.getTime())
  ) {
    throw new Error(
      "Datas da assinatura inválidas."
    );
  }

  return {
    currentPeriodStart,
    currentPeriodEnd,
  };
}

// ==========================================
// 3. IDENTIFICAÇÃO DA ASSINATURA
// ==========================================

const subscriptionMetadataSchema = z.object({
  userId: z.uuid(),

  checkoutAttemptId: z.uuid(),

  plan: z.literal("PREMIUM"),
});

export function getStripeSubscriptionMetadata(
  subscription: Stripe.Subscription
) {
  const result =
    subscriptionMetadataSchema.safeParse(
      subscription.metadata
    );

  if (!result.success) {
    throw new Error(
      "Metadados da assinatura inválidos."
    );
  }

  return result.data;
}

// ==========================================
// 4. IDENTIFICADORES DO STRIPE
// ==========================================

function getStripeObjectId(
  value: string | { id: string } | null | undefined
): string | null {
  if (typeof value === "string") {
    return value;
  }

  return value?.id ?? null;
}


// ==========================================
// 5. VALIDAR PRODUTO E PREÇO
// ==========================================

export function validateStripeSubscriptionProduct(
  subscription: Stripe.Subscription
) {
  const config = getStripeConfig();

  if (subscription.livemode !== false) {
    throw new Error(
      "Ambiente da assinatura inválido."
    );
  }

  if (
    subscription.items.has_more ||
    subscription.items.data.length !== 1
  ) {
    throw new Error(
      "Itens da assinatura inválidos."
    );
  }

  const item = subscription.items.data[0];

  const price = item.price;

  const validProduct =
    item.quantity === 1 &&
    price.id === config.priceId &&
    price.livemode === false &&
    price.type === "recurring" &&
    price.billing_scheme === "per_unit" &&
    price.currency ===
      config.currency.toLowerCase() &&
    price.unit_amount ===
      config.monthlyPriceInCents &&
    price.recurring?.interval === "month" &&
    price.recurring?.interval_count === 1 &&
    price.recurring?.usage_type === "licensed";

  if (!validProduct) {
    throw new Error(
      "Produto da assinatura incompatível."
    );
  }

  return item;
}

// ==========================================
// 6. IDENTIFICAR ASSINATURA DA FATURA
// ==========================================

export function getInvoiceSubscriptionId(
  invoice: Stripe.Invoice
): string | null {
  if (
    invoice.parent?.type !==
      "subscription_details"
  ) {
    return null;
  }

  return getStripeObjectId(
    invoice.parent.subscription_details
      ?.subscription
  );
}

// ==========================================
// 7. VALIDAR FATURA
// ==========================================

export async function getConfirmedSubscriptionInvoice(
  subscription: Stripe.Subscription
): Promise<Stripe.Invoice | null> {
  const config = getStripeConfig();

  const stripe = getStripe();

  const invoiceId = getStripeObjectId(
    subscription.latest_invoice
  );

  if (!invoiceId) {
    return null;
  }

  const invoice =
    await stripe.invoices.retrieve(
      invoiceId
    );

  const subscriptionId =
    getInvoiceSubscriptionId(invoice);

  const invoiceCustomerId =
    getStripeObjectId(invoice.customer);

  const subscriptionCustomerId =
    getStripeObjectId(subscription.customer);

  if (
    invoice.livemode !== false ||
    subscriptionId !== subscription.id ||
    !subscriptionCustomerId ||
    invoiceCustomerId !==
      subscriptionCustomerId ||
    invoice.currency !==
      config.currency.toLowerCase()
  ) {
    throw new Error(
      "Fatura incompatível com a assinatura."
    );
  }

  const validBillingReason =
    invoice.billing_reason ===
      "subscription_create" ||
    invoice.billing_reason ===
      "subscription_cycle";

  const hasConfirmedPayment =
    invoice.status === "paid" &&
    invoice.amount_remaining === 0 &&
    invoice.amount_paid ===
      config.monthlyPriceInCents &&
    invoice.amount_paid_off_stripe === 0 &&
    validBillingReason;

  if (!hasConfirmedPayment) {
    return null;
  }

  return invoice;
}

// ==========================================
// 8. VALIDAR PERÍODO FATURADO
// ==========================================

export function validatePaidSubscriptionPeriod(
  subscription: Stripe.Subscription,
  invoice: Stripe.Invoice
): boolean {
  const config = getStripeConfig();

  const item =
    validateStripeSubscriptionProduct(
      subscription
    );

  if (
    invoice.lines.has_more ||
    invoice.lines.data.length !== 1
  ) {
    return false;
  }

  const line = invoice.lines.data[0];

  if (
    line.parent?.type !==
      "subscription_item_details"
  ) {
    return false;
  }

  const details =
    line.parent.subscription_item_details;

  if (!details) {
    return false;
  }

  const priceId = getStripeObjectId(
    line.pricing?.price_details?.price
  );

  const validLine =
    details.subscription === subscription.id &&
    details.subscription_item === item.id &&
    details.proration === false &&
    priceId === item.price.id &&
    priceId === config.priceId &&
    line.quantity === 1 &&
    line.amount === config.monthlyPriceInCents &&
    line.currency ===
      config.currency.toLowerCase() &&
    line.period.start ===
      item.current_period_start &&
    line.period.end ===
      item.current_period_end;

  return validLine;
}

// ==========================================
// 9. PREPARAR ESTADO DA ASSINATURA
// ==========================================

export async function buildStripeSubscriptionState(
  subscription: Stripe.Subscription
) {
  const metadata =
    getStripeSubscriptionMetadata(
      subscription
    );

  validateStripeSubscriptionProduct(
    subscription
  );

  const period =
    getStripeSubscriptionPeriod(
      subscription
    );

  const customerId = getStripeObjectId(
    subscription.customer
  );

  if (!customerId) {
    throw new Error(
      "Cliente da assinatura inválido."
    );
  }

  const now = Date.now();

  let effectivePeriodEnd =
    period.currentPeriodEnd;

  if (subscription.cancel_at !== null) {
    const cancelAt =
      subscription.cancel_at * 1000;

    if (
      !Number.isFinite(cancelAt) ||
      cancelAt <= 0
    ) {
      throw new Error(
        "Data de cancelamento inválida."
      );
    }

    effectivePeriodEnd = new Date(
      Math.min(
        effectivePeriodEnd.getTime(),
        cancelAt
      )
    );
  }

  const validPeriod =
    period.currentPeriodStart.getTime() <= now &&
    effectivePeriodEnd.getTime() > now;

  let confirmedPayment = false;

  let confirmedInvoiceId: string | null = null;

  // Consultar pagamento somente quando a
  // assinatura estiver apta a receber acesso.

  if (
    subscription.status === "active" &&
    subscription.pause_collection === null &&
    validPeriod
  ) {
    const invoice =
      await getConfirmedSubscriptionInvoice(
        subscription
      );

    if (
      invoice &&
      validatePaidSubscriptionPeriod(
        subscription,
        invoice
      )
    ) {
      confirmedPayment = true;

      confirmedInvoiceId =
        invoice.id ?? null;
    }
  }

  let status =
    resolveStripeSubscriptionStatus(
      subscription.status,
      confirmedPayment
    );

  if (
    subscription.status === "active" &&
    effectivePeriodEnd.getTime() <= now
  ) {
    status = "EXPIRED";
  }

  const cancelAtPeriodEnd =
    subscription.cancel_at_period_end;

  const canceledAt =
    subscription.canceled_at !== null
      ? new Date(
          subscription.canceled_at * 1000
        )
      : null;

  if (
    canceledAt &&
    !Number.isFinite(canceledAt.getTime())
  ) {
    throw new Error(
      "Data de cancelamento inválida."
    );
  }

  return {
    userId: metadata.userId,

    checkoutAttemptId:
      metadata.checkoutAttemptId,

    confirmedPayment,

    confirmedInvoiceId,

    subscriptionData: {
      plan: "PREMIUM" as const,

      status,

      provider: "stripe",

      providerCustomerId: customerId,

      providerSubscriptionId:
        subscription.id,

      currentPeriodStart:
        period.currentPeriodStart,

      currentPeriodEnd:
        effectivePeriodEnd,

      cancelAtPeriodEnd,

      canceledAt,
    },
  };
}

// ==========================================
// 10. PERSISTÊNCIA DA ASSINATURA
// ==========================================

type StripeSubscriptionState =
  Awaited<
    ReturnType<typeof buildStripeSubscriptionState>
  >;

async function persistStripeSubscription(
  tx: Prisma.TransactionClient,
  state: StripeSubscriptionState
) {
  const {
    userId,
    checkoutAttemptId,
    subscriptionData,
  } = state;

  const config = getStripeConfig();

  const attempt =
    await tx.checkoutAttempt.findUnique({
      where: {
        id: checkoutAttemptId,
      },
    });

  // Confirmar propriedade e origem do checkout.

  if (
    !attempt ||
    attempt.userId !== userId ||
    attempt.provider !== "stripe" ||
    attempt.providerPriceId !== config.priceId ||
    attempt.amountInCents !==
      config.monthlyPriceInCents ||
    attempt.currency !== config.currency
  ) {
    throw new Error(
      "Tentativa de checkout incompatível."
    );
  }

  // Aguardar a confirmação do checkout.
  // Eventos recebidos antes dessa confirmação
  // deverão ser processados novamente.

  if (
    attempt.status !== "COMPLETED" ||
    !attempt.providerSessionId ||
    !attempt.completedAt ||
    !attempt.providerCustomerId
  ) {
    throw new Error(
      "Checkout ainda não confirmado."
    );
  }

  if (
    attempt.providerCustomerId !==
      subscriptionData.providerCustomerId
  ) {
    throw new Error(
      "Cliente Stripe incompatível."
    );
  }

  // ========================================
  // VALIDAR ASSINATURA EXISTENTE
  // ========================================

  const existingSubscription =
    await tx.subscription.findUnique({
      where: {
        userId,
      },
    });

  if (existingSubscription) {
    if (
      existingSubscription.provider !== null &&
      existingSubscription.provider !== "stripe"
    ) {
      throw new Error(
        "Provedor de assinatura incompatível."
      );
    }

    if (
      existingSubscription.providerCustomerId &&
      existingSubscription.providerCustomerId !==
        subscriptionData.providerCustomerId
    ) {
      throw new Error(
        "Cliente da assinatura incompatível."
      );
    }

    if (
      existingSubscription.providerSubscriptionId &&
      existingSubscription.providerSubscriptionId !==
        subscriptionData.providerSubscriptionId
    ) {
      throw new Error(
        "Assinatura existente precisa de reconciliação."
      );
    }
  }

  // ========================================
  // PROTEGER A LIBERAÇÃO DO PREMIUM
  // ========================================

  if (
    subscriptionData.status === "ACTIVE" &&
    (
      !state.confirmedPayment ||
      !state.confirmedInvoiceId ||
      subscriptionData.currentPeriodStart.getTime() >
        Date.now() ||
      subscriptionData.currentPeriodEnd.getTime() <=
        Date.now()
    )
  ) {
    throw new Error(
      "Pagamento ou período não confirmado."
    );
  }

  // ========================================
  // CRIAR OU ATUALIZAR ASSINATURA
  // ========================================

  return tx.subscription.upsert({
    where: {
      userId,
    },

    create: {
      userId,
      ...subscriptionData,
    },

    update: {
      ...subscriptionData,
    },

    select: {
      id: true,
      userId: true,
      plan: true,
      status: true,
      currentPeriodStart: true,
      currentPeriodEnd: true,
      cancelAtPeriodEnd: true,
    },
  });
}

// ==========================================
// 11. SINCRONIZAÇÃO TRANSACIONAL
// ==========================================

export async function synchronizeStripeSubscription(
  subscriptionId: string,
  event: Stripe.Event
) {
  if (
    !/^sub_[A-Za-z0-9]+$/.test(subscriptionId) ||
    event.livemode !== false
  ) {
    throw new Error(
      "Evento de assinatura inválido."
    );
  }

  // Verificação inicial de duplicidade.

  const processedEvent =
    await prisma.stripeWebhookEvent.findUnique({
      where: {
        eventId: event.id,
      },
      select: {
        id: true,
      },
    });

  if (processedEvent) {
    return {
      received: true,
      processed: true,
      duplicate: true,
      ignored: false,
    };
  }

  const stripe = getStripe();

  // Identificar o usuário antes de adquirir
  // o bloqueio transacional.

  const initialSubscription =
    await stripe.subscriptions.retrieve(
      subscriptionId
    );

  const metadata =
    getStripeSubscriptionMetadata(
      initialSubscription
    );

  return prisma.$transaction(
    async (tx) => {
      // Serializar sincronizações do mesmo usuário.

      const lockedUsers = await tx.$queryRaw<
        Array<{ id: string }>
      >`
        SELECT "id"
        FROM "User"
        WHERE "id" = ${metadata.userId}
        FOR UPDATE
      `;

      if (lockedUsers.length !== 1) {
        throw new Error(
          "Usuário da assinatura não encontrado."
        );
      }

      // Reservar o evento atomicamente.

      const inserted =
        await tx.stripeWebhookEvent.createMany({
          data: {
            eventId: event.id,
            eventType: event.type,
            livemode: event.livemode,
            providerCreatedAt: new Date(
              event.created * 1000
            ),
          },

          skipDuplicates: true,
        });

      if (inserted.count === 0) {
        return {
          received: true,
          processed: true,
          duplicate: true,
          ignored: false,
        };
      }

      // Consultar novamente após adquirir o
      // bloqueio, evitando gravar um snapshot
      // obtido antes de outra sincronização.

      const currentSubscription =
        await stripe.subscriptions.retrieve(
          subscriptionId
        );

      const state =
        await buildStripeSubscriptionState(
          currentSubscription
        );

      if (
        state.userId !== metadata.userId ||
        state.checkoutAttemptId !==
          metadata.checkoutAttemptId
      ) {
        throw new Error(
          "Identificação da assinatura alterada."
        );
      }

      // Confirmar que a sessão de checkout
      // originou exatamente esta assinatura.

      const attempt =
        await tx.checkoutAttempt.findUnique({
          where: {
            id: state.checkoutAttemptId,
          },
        });

      if (
        !attempt ||
        attempt.userId !== state.userId ||
        attempt.status !== "COMPLETED" ||
        !attempt.providerSessionId
      ) {
        throw new Error(
          "Checkout pendente de confirmação."
        );
      }

      const session =
        await stripe.checkout.sessions.retrieve(
          attempt.providerSessionId
        );

      if (
        session.livemode !== false ||
        session.mode !== "subscription" ||
        session.status !== "complete" ||
        session.client_reference_id !== state.userId ||
        session.metadata?.checkoutAttemptId !==
          state.checkoutAttemptId ||
        getStripeObjectId(session.subscription) !==
          subscriptionId ||
        getStripeObjectId(session.customer) !==
          state.subscriptionData.providerCustomerId
      ) {
        throw new Error(
          "Vínculo da assinatura não confirmado."
        );
      }

      await persistStripeSubscription(
        tx,
        state
      );

      return {
        received: true,
        processed: true,
        duplicate: false,
        ignored: false,
      };
    },
    {
      maxWait: 5_000,
      timeout: 30_000,
    }
  );
}
