-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "imageUrl" TEXT,
    "price" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'unit',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "productId" TEXT,
    "productName" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "qty" INTEGER NOT NULL,

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed default catalogue (owner should update prices)
INSERT INTO "Product" ("id", "name", "imageUrl", "price", "unit", "active", "createdAt")
VALUES
  ('seed-milk', 'Milk', NULL, 0, 'litre', true, CURRENT_TIMESTAMP),
  ('seed-eggs', 'Eggs', NULL, 0, 'piece', true, CURRENT_TIMESTAMP);

-- Backfill existing orders' milkQty/eggQty into OrderItem rows before dropping the columns
INSERT INTO "OrderItem" ("id", "orderId", "productId", "productName", "unit", "unitPrice", "qty")
SELECT md5(random()::text || clock_timestamp()::text || "id" || 'milk'), "id", 'seed-milk', 'Milk', 'litre', 0, "milkQty"
FROM "Order" WHERE "milkQty" > 0;

INSERT INTO "OrderItem" ("id", "orderId", "productId", "productName", "unit", "unitPrice", "qty")
SELECT md5(random()::text || clock_timestamp()::text || "id" || 'eggs'), "id", 'seed-eggs', 'Eggs', 'piece', 0, "eggQty"
FROM "Order" WHERE "eggQty" > 0;

-- AlterTable
ALTER TABLE "Order" DROP COLUMN "eggQty",
DROP COLUMN "milkQty";
