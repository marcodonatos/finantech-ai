-- AlterTable
ALTER TABLE "User" ADD COLUMN     "aiConsent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "aiConsentAt" TIMESTAMP(3),
ADD COLUMN     "aiConsentVersion" TEXT;
