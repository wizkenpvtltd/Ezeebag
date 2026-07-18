-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "amountPaid" DOUBLE PRECISION,
ADD COLUMN     "datePaid" TEXT,
ADD COLUMN     "settled" BOOLEAN NOT NULL DEFAULT false;
