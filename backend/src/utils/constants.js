// ─── DLA REGISTRY v2.2.9 — Constants (migré GDL) ────────────────────────────
// Migration : TIER_PRICES EUR/cents → GDL (BNB Smart Chain BEP-20)
// Ajouts    : LIFETIME tier, EXPIRED payment status

// ── Tiers ────────────────────────────────────────────────────────────────────
const TIERS = {
  FREE:       'FREE',
  PREMIUM:    'PREMIUM',
  ENTERPRISE: 'ENTERPRISE',
  LIFETIME:   'LIFETIME',   // ← Ajouté : paiement unique, accès permanent
};

// ── Rôles ────────────────────────────────────────────────────────────────────
const ROLES = {
  USER:        'USER',
  DEVELOPER:   'DEVELOPER',
  ADMIN:       'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
};

// ── Statuts licence ───────────────────────────────────────────────────────────
const LICENSE_STATUS = {
  ACTIVE:    'ACTIVE',
  INACTIVE:  'INACTIVE',
  EXPIRED:   'EXPIRED',
  REVOKED:   'REVOKED',
  SUSPENDED: 'SUSPENDED',
};

// ── Statuts paiement ──────────────────────────────────────────────────────────
const PAYMENT_STATUS = {
  PENDING:   'PENDING',    // Initié — en attente de l'envoi GDL
  COMPLETED: 'COMPLETED',  // TX confirmée on-chain
  FAILED:    'FAILED',     // TX invalide ou montant incorrect
  REFUNDED:  'REFUNDED',   // Remboursement manuel GDL
  CANCELLED: 'CANCELLED',  // Annulé avant paiement
  EXPIRED:   'EXPIRED',    // Délai de paiement dépassé (24h)
};

// ── Méthodes de paiement ──────────────────────────────────────────────────────
const PAYMENT_METHODS = {
  GDL: 'GDL', // DJOLOG (GDL) BEP-20 — unique méthode acceptée
  // STRIPE:  supprimé en v2.2.9
  // KKIAPAY: supprimé en v2.2.9
};

// ── Prix des plans en GDL ─────────────────────────────────────────────────────
// Taux de référence : 1 GDL ≈ 0.039 USD (mis à jour manuellement)
// Réseau : BNB Smart Chain (BEP-20)
// Précision : unités entières de GDL (pas de décimales dans l'affichage)
const TIER_PRICES = {
  FREE: {
    monthly:  0,
    annual:   0,
    once:     0,
    currency: 'GDL',
    usdRef:   0,
  },
  PREMIUM: {
    monthly:  744,    // ≈ 29 USD/mois
    annual:   7980,   // ≈ 311 USD/an (économie ~10%)
    once:     null,
    currency: 'GDL',
    usdRef:   29,
  },
  ENTERPRISE: {
    monthly:  2538,   // ≈ 99 USD/mois
    annual:   27200,  // ≈ 1 061 USD/an (économie ~10%)
    once:     null,
    currency: 'GDL',
    usdRef:   99,
  },
  LIFETIME: {
    monthly:  null,   // Pas d'abonnement mensuel
    annual:   null,   // Pas d'abonnement annuel
    once:     12800,  // ≈ 499 USD (paiement unique, accès permanent)
    currency: 'GDL',
    usdRef:   499,
  },
};

// Taux de conversion GDL → USD (à mettre à jour régulièrement)
const GDL_USD_RATE = 0.039;

// Durées des plans en jours
const PLAN_DURATION_DAYS = {
  monthly: 30,
  annual:  365,
  once:    null, // LIFETIME = pas d'expiration
};

// ── Limites par tier ──────────────────────────────────────────────────────────
const TIER_LIMITS = {
  FREE: {
    maxLicenses:       3,
    maxActivations:    1,
    validationsPerMin: 10,
    apiKeysAllowed:    1,
  },
  PREMIUM: {
    maxLicenses:       50,
    maxActivations:    5,
    validationsPerMin: 100,
    apiKeysAllowed:    5,
  },
  ENTERPRISE: {
    maxLicenses:       -1,   // Illimité
    maxActivations:    -1,   // Illimité
    validationsPerMin: 1000,
    apiKeysAllowed:    -1,   // Illimité
  },
  LIFETIME: {
    maxLicenses:       -1,   // Illimité
    maxActivations:    -1,   // Illimité
    validationsPerMin: 1000,
    apiKeysAllowed:    -1,   // Illimité
  },
};

// ── Types d'agents IA ─────────────────────────────────────────────────────────
const AGENT_TYPES = {
  SUPPORT:         'SUPPORT',
  SALES:           'SALES',
  LICENSE_MANAGER: 'LICENSE_MANAGER',
  COMPLIANCE:      'COMPLIANCE',
  GENERAL:         'GENERAL',
};

// ── Cache TTL (secondes) ──────────────────────────────────────────────────────
const CACHE_TTL = {
  LICENSE_VALIDATION: 3600,  // 1h — validation externe (WELE CREA, apps clientes)
  USER_SESSION:       900,   // 15 min
  ANALYTICS:          60,    // 1 min
  API_KEY:            3600,  // 1h
  GDL_PLANS:          1800,  // 30 min — infos plans GDL
};

// ── Cache keys ────────────────────────────────────────────────────────────────
const CACHE_KEYS = {
  license:         (key)    => `lic:${key}`,
  licenseValidate: (key)    => `lic:validate:${key}`,
  apiKey:          (hash)   => `apikey:${hash}`,
  user:            (id)     => `user:${id}`,
  analytics:       (period) => `analytics:${period}`,
  rateLimit:       (key)    => `rl:${key}`,
  gdlPlans:        ()       => 'gdl:plans',
};

// ── Système LEVEE DJOLOGBAHA™ ─────────────────────────────────────────────────
const LEVEE = {
  DEV_RATE:     0.02,  // 2% → Développement
  CHARITY_RATE: 0.01,  // 1% → Charité
  TOTAL_RATE:   0.03,  // 3% total prélevé
  NET_RATE:     0.97,  // 97% revient à DLA Registry

  // Calculer la distribution d'un montant GDL
  calculate: (amountGDL) => ({
    dev:     Math.floor(amountGDL * 0.02),
    charity: Math.floor(amountGDL * 0.01),
    net:     amountGDL - Math.floor(amountGDL * 0.02) - Math.floor(amountGDL * 0.01),
  }),
};

module.exports = {
  TIERS,
  ROLES,
  LICENSE_STATUS,
  PAYMENT_STATUS,
  PAYMENT_METHODS,
  TIER_PRICES,
  TIER_LIMITS,
  AGENT_TYPES,
  CACHE_TTL,
  CACHE_KEYS,
  LEVEE,
  GDL_USD_RATE,
  PLAN_DURATION_DAYS,
};
