DO $$
BEGIN
    CREATE TYPE "SubscriptionPlan" AS ENUM ('Monthly', 'Quarterly');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "seller_profiles"
    ALTER COLUMN "subscriptionPlan" DROP DEFAULT,
    ALTER COLUMN "subscriptionPlan" TYPE "SubscriptionPlan"
        USING ("subscriptionPlan"::text::"SubscriptionPlan"),
    ALTER COLUMN "subscriptionPlan" SET DEFAULT 'Monthly';
