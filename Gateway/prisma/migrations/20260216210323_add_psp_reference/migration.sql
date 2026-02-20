/*
  Warnings:

  - A unique constraint covering the columns `[pspReference]` on the table `Transaction` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "finalAmount" DOUBLE PRECISION,
ADD COLUMN     "pspReference" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_pspReference_key" ON "Transaction"("pspReference");
