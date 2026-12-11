-- CreateEnum
CREATE TYPE "AIUsagePeriod" AS ENUM ('DAILY', 'MONTHLY');

-- CreateTable
CREATE TABLE "AIUsage" (
    "id" TEXT NOT NULL,
    "period" "AIUsagePeriod" NOT NULL,
    "periodStart" DATE NOT NULL,
    "requests" INTEGER NOT NULL DEFAULT 0,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIUsage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AIGlobalUsage" (
    "id" TEXT NOT NULL,
    "period" "AIUsagePeriod" NOT NULL,
    "periodStart" DATE NOT NULL,
    "requests" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AIGlobalUsage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AIUsage_period_periodStart_idx" ON "AIUsage"("period", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "AIUsage_userId_period_periodStart_key" ON "AIUsage"("userId", "period", "periodStart");

-- CreateIndex
CREATE UNIQUE INDEX "AIGlobalUsage_period_periodStart_key" ON "AIGlobalUsage"("period", "periodStart");

-- AddForeignKey
ALTER TABLE "AIUsage" ADD CONSTRAINT "AIUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
