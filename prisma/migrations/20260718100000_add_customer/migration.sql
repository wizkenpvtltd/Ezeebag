-- CreateTable
CREATE TABLE "Customer" (
    "phone" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "houseNumber" TEXT,
    "balance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Customer_pkey" PRIMARY KEY ("phone")
);
