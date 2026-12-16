CREATE TABLE "delivery_regions" (
    "id" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "deliveryFee" DOUBLE PRECISION NOT NULL DEFAULT 15,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "delivery_regions_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "orders" ADD COLUMN "deliveryRegionId" TEXT;

CREATE INDEX "delivery_regions_sellerId_isActive_idx" ON "delivery_regions"("sellerId", "isActive");
CREATE UNIQUE INDEX "delivery_regions_sellerId_name_key" ON "delivery_regions"("sellerId", "name");
CREATE INDEX "orders_deliveryRegionId_idx" ON "orders"("deliveryRegionId");

ALTER TABLE "delivery_regions"
ADD CONSTRAINT "delivery_regions_sellerId_fkey"
FOREIGN KEY ("sellerId") REFERENCES "seller_profiles"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "orders"
ADD CONSTRAINT "orders_deliveryRegionId_fkey"
FOREIGN KEY ("deliveryRegionId") REFERENCES "delivery_regions"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "delivery_regions" ("id", "sellerId", "name", "description", "deliveryFee", "isActive", "updatedAt")
SELECT
    gen_random_uuid()::text,
    "id",
    "campus",
    'Default delivery location',
    "deliveryFee",
    true,
    CURRENT_TIMESTAMP
FROM "seller_profiles"
WHERE NULLIF(BTRIM("campus"), '') IS NOT NULL
ON CONFLICT ("sellerId", "name") DO NOTHING;

UPDATE "orders" AS o
SET "deliveryRegionId" = r."id"
FROM "delivery_regions" AS r
WHERE o."sellerId" = r."sellerId"
  AND o."deliveryCampus" = r."name";
