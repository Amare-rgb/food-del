CREATE TABLE "campuses" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subtitle" TEXT,
    "imageUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campuses_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "campuses_name_key" ON "campuses"("name");
CREATE INDEX "campuses_isActive_sortOrder_idx" ON "campuses"("isActive", "sortOrder");

-- Seed the default UoG campuses so the mobile app keeps working
-- even before the admin adds custom campuses.
INSERT INTO "campuses" ("id", "name", "subtitle", "imageUrl", "isActive", "sortOrder", "updatedAt")
VALUES
    (gen_random_uuid()::text, 'Tewodros', 'Main Science & Humanities', 'https://images.unsplash.com/photo-1562774053-701939374585?w=800', true, 1, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Maraki', 'Social Sciences & Law', 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=800', true, 2, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'Atse Fasil', 'Institute of Technology', 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800', true, 3, CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'GC', 'Graduate & Continuing Education', 'https://images.unsplash.com/photo-1562774053-701939374585?w=800', true, 4, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;
