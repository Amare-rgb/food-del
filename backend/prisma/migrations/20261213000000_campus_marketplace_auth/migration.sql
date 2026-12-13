-- CreateEnum
CREATE TYPE "SubscriptionPlan" AS ENUM ('Monthly', 'Quarterly');

-- AlterEnum
ALTER TYPE "OrderStatus" ADD VALUE 'ready_for_pickup';
ALTER TYPE "OrderStatus" ADD VALUE 'out_for_delivery';

-- AlterTable
ALTER TABLE "users" ADD COLUMN "campus" TEXT,
ADD COLUMN "dormBlock" TEXT,
ADD COLUMN "dormRoom" TEXT,
ADD COLUMN "staffOrStudentId" TEXT;

-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN "campus" TEXT,
ADD COLUMN "inStock" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "isMostSold" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "isNew" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "productCategory" TEXT,
ADD COLUMN "sellerId" TEXT;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN "campus" TEXT,
ADD COLUMN "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN "dormBlock" TEXT,
ADD COLUMN "dormRoom" TEXT,
ADD COLUMN "sellerId" TEXT,
ALTER COLUMN "deliveryLat" DROP NOT NULL,
ALTER COLUMN "deliveryLng" DROP NOT NULL;

-- CreateTable
CREATE TABLE "seller_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ownerName" TEXT,
    "businessName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "campus" TEXT NOT NULL,
    "landmark" TEXT,
    "operatingHours" TEXT,
    "phone" TEXT NOT NULL,
    "payoutPhone" TEXT,
    "description" TEXT,
    "imageUrl" TEXT,
    "bannerUrl" TEXT,
    "licenseUrl" TEXT,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 5,
    "deliveryTime" TEXT NOT NULL DEFAULT '15-20 mins',
    "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 15,
    "isOpen" BOOLEAN NOT NULL DEFAULT true,
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "subscriptionPlan" "SubscriptionPlan" NOT NULL DEFAULT 'Monthly',
    "subscriptionExpiry" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seller_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorites" (
    "userId" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorites_pkey" PRIMARY KEY ("userId","menuItemId")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "seller_profiles_userId_key" ON "seller_profiles"("userId");
CREATE INDEX "seller_profiles_campus_isApproved_subscriptionExpiry_idx" ON "seller_profiles"("campus", "isApproved", "subscriptionExpiry");
CREATE INDEX "seller_profiles_isApproved_idx" ON "seller_profiles"("isApproved");
CREATE INDEX "favorites_menuItemId_idx" ON "favorites"("menuItemId");
CREATE UNIQUE INDEX "refresh_tokens_tokenHash_key" ON "refresh_tokens"("tokenHash");
CREATE INDEX "refresh_tokens_userId_expiresAt_idx" ON "refresh_tokens"("userId", "expiresAt");
CREATE UNIQUE INDEX "users_staffOrStudentId_key" ON "users"("staffOrStudentId");
CREATE INDEX "menu_items_sellerId_inStock_idx" ON "menu_items"("sellerId", "inStock");
CREATE INDEX "menu_items_campus_idx" ON "menu_items"("campus");
CREATE INDEX "orders_sellerId_createdAt_idx" ON "orders"("sellerId", "createdAt");

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "seller_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "orders" ADD CONSTRAINT "orders_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "seller_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "seller_profiles" ADD CONSTRAINT "seller_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "menu_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
