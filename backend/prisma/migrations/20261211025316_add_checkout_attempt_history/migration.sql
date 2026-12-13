/*
  Warnings:

  - You are about to drop the `StripeWebhookEvent` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropIndex
DROP INDEX "CheckoutAttempt_userId_key";

-- AlterTable
ALTER TABLE "CheckoutAttempt" ADD COLUMN     "cancelUrl" TEXT,
ADD COLUMN     "successUrl" TEXT;

-- DropTable
DROP TABLE "StripeWebhookEvent";

-- CreateIndex
CREATE INDEX "CheckoutAttempt_userId_createdAt_idx" ON "CheckoutAttempt"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "CheckoutAttempt_userId_status_idx" ON "CheckoutAttempt"("userId", "status");
