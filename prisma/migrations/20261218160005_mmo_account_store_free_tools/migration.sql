-- AlterTable
ALTER TABLE "products" ADD COLUMN     "bulkMinQty" INTEGER,
ADD COLUMN     "bulkPriceVnd" INTEGER,
ADD COLUMN     "deliveryMode" TEXT NOT NULL DEFAULT 'AUTO_STOCK',
ADD COLUMN     "durationLabel" TEXT,
ADD COLUMN     "warrantyLabel" TEXT,
ALTER COLUMN "categoryName" SET DEFAULT 'Tài khoản AI';

-- CreateTable
CREATE TABLE "account_stocks" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "credential" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "orderId" TEXT,
    "buyerId" TEXT,
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_stocks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "account_stocks_productId_status_idx" ON "account_stocks"("productId", "status");

-- CreateIndex
CREATE INDEX "account_stocks_orderId_idx" ON "account_stocks"("orderId");

-- CreateIndex
CREATE INDEX "account_stocks_buyerId_idx" ON "account_stocks"("buyerId");

-- AddForeignKey
ALTER TABLE "account_stocks" ADD CONSTRAINT "account_stocks_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_stocks" ADD CONSTRAINT "account_stocks_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_stocks" ADD CONSTRAINT "account_stocks_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
