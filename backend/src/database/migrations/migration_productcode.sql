-- ============================================================
-- Migration DLA Registry v2.2.9
-- Ajout : productCode, developerName, developerEmail, webhookUrl
-- À exécuter dans PostgreSQL (docker exec -it postgres-dla psql ...)
-- ============================================================

-- Ajouter productCode
ALTER TABLE licenses
  ADD COLUMN IF NOT EXISTS "productCode"    VARCHAR(64),
  ADD COLUMN IF NOT EXISTS "developerName"  VARCHAR(255) DEFAULT 'DJOLOGBAHA™',
  ADD COLUMN IF NOT EXISTS "developerEmail" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "webhookUrl"     VARCHAR(500);

-- Ajouter LIFETIME au ENUM tier si pas déjà présent
ALTER TYPE "enum_licenses_tier" ADD VALUE IF NOT EXISTS 'LIFETIME';

-- Index pour les recherches par productCode
CREATE INDEX IF NOT EXISTS idx_licenses_product_code ON licenses("productCode");

-- Mettre à jour les licences existantes avec le productCode DJOLOGBAHA
UPDATE licenses
SET "productCode"   = 'DJOLOGBAHA_MINING',
    "developerName" = 'DJOLOGBAHA™',
    "developerEmail"= 'djologbaha@gmail.com'
WHERE "productName" ILIKE '%djologbaha%'
  AND "productCode" IS NULL;

-- Vérification
SELECT "productCode", COUNT(*) as total
FROM licenses
GROUP BY "productCode"
ORDER BY total DESC;

-- ============================================================
-- CATALOGUE DES PRODUCT CODES DJOLOGBAHA™ (référence)
-- ============================================================
-- DJOLOGBAHA_MINING    → DJOLOGBAHA v2.2.9 (Minage & Récupération Crypto)
-- DJOLOGBAHA_WALLET    → Future app portefeuille crypto
-- DJOLOGBAHA_TRADER    → Future app trading IA
-- DJOLOGBAHA_ACADEMY   → Future plateforme de formation
-- (tout autre code)    → N'importe quelle app, peu importe son nom
-- ============================================================
