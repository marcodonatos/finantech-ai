/*
  Warnings:

  - You are about to drop the column `amount` on the `Investment` table. All the data in the column will be lost.
  - You are about to drop the column `investedAt` on the `Investment` table. All the data in the column will be lost.
  - Added the required column `averagePrice` to the `Investment` table without a default value. This is not possible if the table is not empty.
  - Added the required column `currentPrice` to the `Investment` table without a default value. This is not possible if the table is not empty.
  - Added the required column `quantity` to the `Investment` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ticker` to the `Investment` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Investment" DROP COLUMN "amount",
DROP COLUMN "investedAt",
ADD COLUMN     "averagePrice" DECIMAL(14,2) NOT NULL,
ADD COLUMN     "currentPrice" DECIMAL(14,2) NOT NULL,
ADD COLUMN     "quantity" DECIMAL(18,8) NOT NULL,
ADD COLUMN     "ticker" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Investment_userId_idx" ON "Investment"("userId");
