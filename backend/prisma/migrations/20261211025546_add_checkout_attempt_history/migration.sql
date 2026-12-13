
BEGIN;

-- CreateTable
CREATE TABLE "StripeWebhookEvent" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "livemode" BOOLEAN NOT NULL DEFAULT false,
    "providerCreatedAt" TIMESTAMP(3) NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StripeWebhookEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StripeWebhookEvent_eventId_key"
ON "StripeWebhookEvent"("eventId");

-- CreateIndex
CREATE INDEX "StripeWebhookEvent_eventType_processedAt_idx"
ON "StripeWebhookEvent"("eventType", "processedAt");

-- CreateIndex
CREATE INDEX "StripeWebhookEvent_processedAt_idx"
ON "StripeWebhookEvent"("processedAt");

-- Prevent multiple active checkout attempts
CREATE UNIQUE INDEX "CheckoutAttempt_active_userId_key"
ON "CheckoutAttempt" ("userId")
WHERE "status" IN ('CREATING', 'OPEN');

COMMIT;
