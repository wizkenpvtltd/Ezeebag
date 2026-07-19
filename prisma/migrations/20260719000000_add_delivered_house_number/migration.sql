-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "delivered" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "houseNumber" TEXT;

-- Backfill houseNumber on existing orders from the Customer table where a match exists
UPDATE "Order" o
SET "houseNumber" = c."houseNumber"
FROM "Customer" c
WHERE o.phone = c.phone AND o."houseNumber" IS NULL AND c."houseNumber" IS NOT NULL;
