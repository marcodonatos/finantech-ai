
import type Stripe from "stripe";

import { prisma } from "../lib/prisma";
import { getStripe } from "../lib/stripe";
import { getStripeConfig } from "../config/stripeConfig";

// ==========================================
// 1. ERROS DE RECONCILIAÇÃO
// ==========================================

export class CheckoutReconciliationError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number = 409
  ) {
    super(message);

    this.name = "CheckoutReconciliationError";
  }
}

// ==========================================
// 2. IDENTIFICADORES DO STRIPE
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
// 3. CLASSIFICAR SESSÃO DE CHECKOUT
// ==========================================

export function resolveCheckoutSessionStatus(
  session: Stripe.Checkout.Session
) {
  switch (session.status) {
    case "open":
      return "OPEN" as const;

    case "complete":
      return "COMPLETED" as const;

    case "expired":
      return "EXPIRED" as const;

    default:
      throw new CheckoutReconciliationError(
        "CHECKOUT_STATUS_UNKNOWN",
        "Não foi possível identificar a situação do checkout."
      );
  }
}

// ==========================================
// 4. CONSULTAR TENTATIVA EXISTENTE
// ==========================================

export async function inspectCheckoutAttempt(
  userId: string
) {
  const config = getStripeConfig();

  const attempt =
    await prisma.checkoutAttempt.findUnique({
      where: {
        userId,
      },
    });

  if (!attempt) {
    return null;
  }

  if (
    attempt.provider !== "stripe" ||
    attempt.providerPriceId !== config.priceId ||
    attempt.amountInCents !==
      config.monthlyPriceInCents ||
    attempt.currency !== config.currency
  ) {
    throw new CheckoutReconciliationError(
      "CHECKOUT_ATTEMPT_MISMATCH",
      "Tentativa de checkout incompatível."
    );
  }

  // Uma tentativa sem identificador de sessão
  // pode representar uma requisição interrompida.

  if (!attempt.providerSessionId) {
    return {
      attempt,
      session: null,
      status: "UNCONFIRMED" as const,
    };
  }

  const stripe = getStripe();

  const session =
    await stripe.checkout.sessions.retrieve(
      attempt.providerSessionId
    );

  const customerId = getStripeObjectId(
    session.customer
  );

  if (
    session.livemode !== false ||
    session.mode !== "subscription" ||
    session.id !== attempt.providerSessionId ||
    session.client_reference_id !== userId ||
    session.metadata?.userId !== userId ||
    session.metadata?.checkoutAttemptId !==
      attempt.id ||
    session.metadata?.plan !== "PREMIUM" ||
    (
      attempt.providerCustomerId !== null &&
      attempt.providerCustomerId !== customerId
    )
  ) {
    throw new CheckoutReconciliationError(
      "CHECKOUT_SESSION_MISMATCH",
      "Sessão de checkout incompatível."
    );
  }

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
    !item.price ||
    item.price.id !== attempt.providerPriceId ||
    item.price.unit_amount !==
      attempt.amountInCents ||
    item.price.currency !==
      attempt.currency.toLowerCase()
  ) {
    throw new CheckoutReconciliationError(
      "CHECKOUT_ITEMS_MISMATCH",
      "Produto do checkout incompatível."
    );
  }

  return {
    attempt,
    session,
    status: resolveCheckoutSessionStatus(
      session
    ),
  };
}

// ==========================================
// 5. RECONCILIAR TENTATIVA DE CHECKOUT
// ==========================================

export async function reconcileCheckoutAttempt(
  userId: string
) {
  const inspected =
    await inspectCheckoutAttempt(userId);

  if (!inspected) {
    return null;
  }

  const { attempt, session, status } =
    inspected;

  
    if (!session) {
    const minimumRemainingTime =
        31 * 60 * 1000;

    const canRecover =
        attempt.status === "CREATING" &&
        attempt.providerSessionId === null &&
        attempt.providerCustomerId === null &&
        attempt.completedAt === null &&
        Boolean(attempt.idempotencyKey) &&
        attempt.expiresAt !== null &&
        attempt.expiresAt.getTime() -
        Date.now() >= minimumRemainingTime;

    if (!canRecover) {
        throw new CheckoutReconciliationError(
        "CHECKOUT_UNCONFIRMED",
        "A tentativa anterior precisa de confirmação."
        );
    }

    return {
        attempt,
        session: null,
        status: "RECOVERABLE" as const,
    };
    }


  const customerId = getStripeObjectId(
    session.customer
  );

  if (
    status === "COMPLETED" &&
    (
      !customerId ||
      !getStripeObjectId(session.subscription)
    )
  ) {
    throw new CheckoutReconciliationError(
      "CHECKOUT_COMPLETION_UNCONFIRMED",
      "Conclusão do checkout não confirmada."
    );
  }

  return prisma.$transaction(
    async (tx) => {
      // Serializar alterações do mesmo usuário.

      const lockedUsers = await tx.$queryRaw<
        Array<{ id: string }>
      >`
        SELECT "id"
        FROM "User"
        WHERE "id" = ${userId}
        FOR UPDATE
      `;

      if (lockedUsers.length !== 1) {
        throw new CheckoutReconciliationError(
          "CHECKOUT_USER_NOT_FOUND",
          "Usuário não encontrado."
        );
      }

      const current =
        await tx.checkoutAttempt.findUnique({
          where: {
            userId,
          },
        });

      // Impedir atualização de uma tentativa
      // substituída ou alterada durante a consulta.

      if (
        !current ||
        current.id !== attempt.id ||
        current.idempotencyKey !==
          attempt.idempotencyKey ||
        current.providerSessionId !== session.id ||
        current.updatedAt.getTime() !==
          attempt.updatedAt.getTime() ||
        current.status !== attempt.status
      ) {
        throw new CheckoutReconciliationError(
          "CHECKOUT_STATE_CHANGED",
          "A situação do checkout foi alterada. Tente novamente."
        );
      }

      // Não reverter estados terminais.

      if (
        (
          current.status === "COMPLETED" ||
          current.status === "EXPIRED"
        ) &&
        current.status !== status
      ) {
        throw new CheckoutReconciliationError(
          "CHECKOUT_STATE_CONFLICT",
          "A tentativa precisa de revisão."
        );
      }

      if (
        current.providerCustomerId !== null &&
        current.providerCustomerId !== customerId
      ) {
        throw new CheckoutReconciliationError(
          "CHECKOUT_CUSTOMER_MISMATCH",
          "Cliente Stripe incompatível."
        );
      }

      if (
        status === "OPEN" &&
        (
          !session.url ||
          session.expires_at * 1000 <= Date.now()
        )
      ) {
        throw new CheckoutReconciliationError(
          "CHECKOUT_SESSION_UNAVAILABLE",
          "A sessão não está mais disponível."
        );
      }

      const updated =
        await tx.checkoutAttempt.update({
          where: {
            id: current.id,
          },

          data: {
            status,

            providerCustomerId: customerId,

            expiresAt: new Date(
              session.expires_at * 1000
            ),

            completedAt:
              status === "COMPLETED"
                ? current.completedAt ?? new Date()
                : null,
          },
        });

      return {
        attempt: updated,
        session,
        status,
      };
    },
    {
      maxWait: 5_000,
      timeout: 10_000,
    }
  );
}
