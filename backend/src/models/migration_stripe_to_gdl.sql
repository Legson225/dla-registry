-- ─── DLA REGISTRY v2.2.9 — Migration PostgreSQL : Stripe → GDL ─────────────
-- Exécuter via phpPgAdmin (LWS cPanel) ou Terminal cPanel
-- Base de données : cp2558664p23_dla

BEGIN;

-- ══════════════════════════════════════════════════════════════════════════════
-- TABLE : payments
-- Suppression champs Stripe → Ajout champs GDL
-- ══════════════════════════════════════════════════════════════════════════════

-- Supprimer les colonnes Stripe
ALTER TABLE payments DROP COLUMN IF EXISTS "stripePaymentIntentId";
ALTER TABLE payments DROP COLUMN IF EXISTS "stripeSessionId";
ALTER TABLE payments DROP COLUMN IF EXISTS "stripeCustomerId";

-- Modifier le type de amount (cents → decimal GDL 18,8)
ALTER TABLE payments ALTER COLUMN amount TYPE DECIMAL(18,8) USING amount::DECIMAL(18,8);

-- Modifier currency defaultValue
ALTER TABLE payments ALTER COLUMN currency SET DEFAULT 'GDL';
UPDATE payments SET currency = 'GDL' WHERE currency != 'GDL' OR currency IS NULL;

-- Modifier paymentMethod enum
ALTER TABLE payments DROP CONSTRAINT IF EXISTS "payments_paymentMethod_check";
ALTER TABLE payments ALTER COLUMN "paymentMethod" TYPE VARCHAR(20);
UPDATE payments SET "paymentMethod" = 'GDL';
ALTER TABLE payments ALTER COLUMN "paymentMethod" SET DEFAULT 'GDL';

-- Ajouter colonnes GDL
ALTER TABLE payments ADD COLUMN IF NOT EXISTS reference        VARCHAR(100) UNIQUE;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS "txHash"         VARCHAR(66)  UNIQUE;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS "verifiedOnChain" BOOLEAN     DEFAULT FALSE;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS "senderAddress"  VARCHAR(42);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS "blockNumber"    BIGINT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS "chainId"        INTEGER      DEFAULT 56;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS "billingPeriod"  VARCHAR(10);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS "leveeDevAmount"      DECIMAL(18,8) DEFAULT 0;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS "leveeCharityAmount"  DECIMAL(18,8) DEFAULT 0;

-- Ajouter LIFETIME dans le enum tier
DO $$ BEGIN
  ALTER TYPE "enum_payments_tier" ADD VALUE IF NOT EXISTS 'LIFETIME';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Ajouter statut EXPIRED
DO $$ BEGIN
  ALTER TYPE "enum_payments_status" ADD VALUE IF NOT EXISTS 'EXPIRED';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Index GDL
CREATE INDEX IF NOT EXISTS idx_payments_reference ON payments(reference) WHERE reference IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payments_txhash    ON payments("txHash")   WHERE "txHash" IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_payments_status    ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_tier      ON payments(tier);

-- ══════════════════════════════════════════════════════════════════════════════
-- TABLE : subscriptions
-- Suppression champs Stripe → Ajout champs GDL
-- ══════════════════════════════════════════════════════════════════════════════

-- Supprimer les colonnes Stripe
ALTER TABLE subscriptions DROP COLUMN IF EXISTS "stripeSubscriptionId";
ALTER TABLE subscriptions DROP COLUMN IF EXISTS "stripePriceId";
ALTER TABLE subscriptions DROP COLUMN IF EXISTS "stripeCustomerId";

-- Ajouter colonnes GDL
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS "gdlTxHash"          VARCHAR(66);
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS "gdlSenderAddress"   VARCHAR(42);
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS "amountGDL"          DECIMAL(18,8);
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS "billingPeriod"      VARCHAR(10) DEFAULT 'monthly';
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS "autoRenew"          BOOLEAN     DEFAULT FALSE;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS "renewalReminderSentAt" TIMESTAMP;

-- Ajouter LIFETIME dans tier
DO $$ BEGIN
  ALTER TYPE "enum_subscriptions_tier" ADD VALUE IF NOT EXISTS 'LIFETIME';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Ajouter statut EXPIRED dans subscriptions
DO $$ BEGIN
  ALTER TYPE "enum_subscriptions_status" ADD VALUE IF NOT EXISTS 'EXPIRED';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Index
CREATE INDEX IF NOT EXISTS idx_subs_status         ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_subs_period_end      ON subscriptions("currentPeriodEnd");
CREATE INDEX IF NOT EXISTS idx_subs_gdl_txhash      ON subscriptions("gdlTxHash") WHERE "gdlTxHash" IS NOT NULL;

-- ══════════════════════════════════════════════════════════════════════════════
-- TABLE : users
-- Suppression stripeCustomerId → Ajout gdlWalletAddress
-- ══════════════════════════════════════════════════════════════════════════════

-- Supprimer stripeCustomerId
ALTER TABLE users DROP COLUMN IF EXISTS "stripeCustomerId";

-- Ajouter colonnes GDL
ALTER TABLE users ADD COLUMN IF NOT EXISTS "gdlWalletAddress"    VARCHAR(42);
ALTER TABLE users ADD COLUMN IF NOT EXISTS "gdlTotalPaid"        DECIMAL(18,8) DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS "lifetimeActivatedAt" TIMESTAMP;

-- Ajouter LIFETIME dans tier users
DO $$ BEGIN
  ALTER TYPE "enum_users_tier" ADD VALUE IF NOT EXISTS 'LIFETIME';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ══════════════════════════════════════════════════════════════════════════════
-- TABLE : licenses
-- Ajouter LIFETIME dans tier (si pas encore présent)
-- ══════════════════════════════════════════════════════════════════════════════

DO $$ BEGIN
  ALTER TYPE "enum_licenses_tier" ADD VALUE IF NOT EXISTS 'LIFETIME';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Renommer currentActivations → activationCount si nécessaire
ALTER TABLE licenses RENAME COLUMN IF EXISTS "currentActivations" TO "activationCount";

COMMIT;

-- ══════════════════════════════════════════════════════════════════════════════
-- VÉRIFICATION post-migration
-- ══════════════════════════════════════════════════════════════════════════════
SELECT
  'payments'      AS table_name,
  COUNT(*)        AS total_rows,
  COUNT(CASE WHEN currency = 'GDL' THEN 1 END) AS gdl_payments
FROM payments

UNION ALL

SELECT
  'subscriptions' AS table_name,
  COUNT(*)        AS total_rows,
  COUNT(CASE WHEN "gdlTxHash" IS NOT NULL THEN 1 END) AS gdl_subs
FROM subscriptions

UNION ALL

SELECT
  'users'         AS table_name,
  COUNT(*)        AS total_rows,
  COUNT(CASE WHEN "gdlWalletAddress" IS NOT NULL THEN 1 END) AS with_wallet
FROM users;
