-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE 'ready_for_pickup';

-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN     "isMostSold" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isNew" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sellerId" TEXT;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "deliveryCampus" TEXT,
ADD COLUMN     "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 15,
ADD COLUMN     "sellerId" TEXT,
ADD COLUMN     "sellerName" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "campus" TEXT,
ADD COLUMN     "dormBlock" TEXT,
ADD COLUMN     "dormRoom" TEXT,
ADD COLUMN     "staffOrStudentId" TEXT;

-- CreateTable
CREATE TABLE "seller_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ownerName" TEXT,
    "businessName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "campus" TEXT NOT NULL,
    "landmark" TEXT,
    "operatingHours" TEXT DEFAULT '07:30 AM - 09:30 PM',
    "phone" TEXT NOT NULL,
    "payoutPhone" TEXT,
    "description" TEXT,
    "imageUrl" TEXT,
    "bannerUrl" TEXT,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
    "deliveryTime" TEXT NOT NULL DEFAULT '15-20 mins',
    "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 15,
    "isOpen" BOOLEAN NOT NULL DEFAULT true,
    "isApproved" BOOLEAN NOT NULL DEFAULT true,
    "subscriptionPlan" TEXT NOT NULL DEFAULT 'Monthly',
    "subscriptionExpiry" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seller_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "seller_profiles_userId_key" ON "seller_profiles"("userId");

-- CreateIndex
CREATE INDEX "seller_profiles_campus_idx" ON "seller_profiles"("campus");

-- CreateIndex
CREATE INDEX "seller_profiles_isApproved_idx" ON "seller_profiles"("isApproved");

-- CreateIndex
CREATE INDEX "menu_items_sellerId_idx" ON "menu_items"("sellerId");

-- CreateIndex
CREATE INDEX "orders_sellerId_idx" ON "orders"("sellerId");

-- AddForeignKey
ALTER TABLE "seller_profiles" ADD CONSTRAINT "seller_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "seller_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "seller_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
