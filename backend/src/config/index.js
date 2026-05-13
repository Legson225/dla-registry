// ─── DLA REGISTRY v2.2.9 — Config (migré GDL) ────────────────────────────────
// Supprimé : Stripe, SendGrid, KkiaPay
// Ajouté   : GDL (BNB Smart Chain), LEVEE DJOLOGBAHA™

require('dotenv').config();

const config = {
  env:  process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,

  // ── Application ─────────────────────────────────────────────────────────────
  app: {
    name:        process.env.APP_NAME        || 'DLA Registry',
    version:     '2.2.9',
    ecosystem:   'DJOLOGBAHA™',
    frontendUrl: process.env.FRONTEND_URL    || 'http://localhost:5173',
    apiUrl:      process.env.APP_URL         || 'http://localhost:3000',
  },

  // ── Base de données PostgreSQL ───────────────────────────────────────────────
  db: {
    host:     process.env.DB_HOST     || 'localhost',
    port:     parseInt(process.env.DB_PORT, 10) || 5432,
    name:     process.env.DB_NAME     || 'cp2558664p23_dla',
    user:     process.env.DB_USER     || 'cp2558664p23_admin',
    password: process.env.DB_PASSWORD || '',
    url:      process.env.DATABASE_URL,
    pool: {
      max:     10,
      min:     2,
      acquire: 30000,
      idle:    10000,
    },
  },

  // ── Redis (cache / rate limiting) ────────────────────────────────────────────
  redis: {
    host:     process.env.REDIS_HOST     || 'localhost',
    port:     parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db:       parseInt(process.env.REDIS_DB, 10)   || 0,
  },

  // ── JWT ──────────────────────────────────────────────────────────────────────
  jwt: {
    secret:         process.env.JWT_SECRET         || 'fallback_dev_secret_min_64_chars_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    accessExpires:  process.env.JWT_EXPIRY          || '24h',
    refreshExpires: process.env.JWT_REFRESH_EXPIRY  || '30d',
  },

  // ── DJOLOG (GDL) — BNB Smart Chain ───────────────────────────────────────────
  // Stripe + KkiaPay supprimés en v2.2.9
  gdl: {
    walletAddress:   process.env.GDL_WALLET_ADDRESS   || '0xDa46212A32596AE34857b33b71b28B7480F41F59',
    contractAddress: process.env.GDL_CONTRACT_ADDRESS || '0xdEe597C426fA07f8434A4dD625F4c59BA5DFBA02',
    bscRpcUrl:       process.env.BSC_RPC_URL          || 'https://bsc-dataseed.binance.org',
    chainId:         parseInt(process.env.BSC_CHAIN_ID || '56'),
    testMode:        process.env.GDL_TEST_MODE === 'true',
    bscscanKey:      process.env.BSCSCAN_API_KEY      || '',
    isTestnet:       parseInt(process.env.BSC_CHAIN_ID || '56') === 97,
  },

  // ── Système LEVEE DJOLOGBAHA™ ────────────────────────────────────────────────
  levee: {
    devRate:        parseFloat(process.env.LEVEE_DEV_RATE     || '2'),   // %
    charityRate:    parseFloat(process.env.LEVEE_CHARITY_RATE || '1'),   // %
    charityWallet:  process.env.LEVEE_CHARITY_WALLET || '',
    totalRate () { return this.devRate + this.charityRate; },
    netRate   () { return 100 - this.devRate - this.charityRate; },
  },

  // ── Email SMTP ───────────────────────────────────────────────────────────────
  // Uniquement SMTP via nodemailer — SendGrid supprimé
  email: {
    host:     process.env.SMTP_HOST     || 'mail.djologbaha.com',
    port:     parseInt(process.env.SMTP_PORT || '465'),
    secure:   process.env.SMTP_SECURE   === 'true',
    user:     process.env.SMTP_USER     || 'noreply@djologbaha.com',
    pass:     process.env.SMTP_PASS     || '',
    from:     process.env.SMTP_FROM     || '"DLA Registry" <noreply@djologbaha.com>',
    devMode:  process.env.SMTP_DEV_MODE === 'true',  // true = log console, pas d'envoi réel
  },

  // ── Anthropic API (Agents IA) ─────────────────────────────────────────────────
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    model:  process.env.ANTHROPIC_MODEL   || 'claude-sonnet-4-6',
    enabled: process.env.FEATURE_AI_AGENTS === 'true',
  },

  // ── Stockage S3 (optionnel) ──────────────────────────────────────────────────
  storage: {
    bucket:    process.env.S3_BUCKET     || 'dla-registry-dev',
    region:    process.env.S3_REGION     || 'eu-west-1',
    accessKey: process.env.S3_ACCESS_KEY || '',
    secretKey: process.env.S3_SECRET_KEY || '',
  },

  // ── Sécurité ─────────────────────────────────────────────────────────────────
  security: {
    encryptionKey:      process.env.ENCRYPTION_KEY  || 'default_dev_key_32chars_xxxxxxxx',
    adminSecretKey:     process.env.ADMIN_SECRET_KEY || '',
    bcryptRounds:       parseInt(process.env.BCRYPT_ROUNDS          || '12'),
    rateLimitWindowMs:  parseInt(process.env.RATE_LIMIT_WINDOW_MS   || '900000'),
    rateLimitMax:       parseInt(process.env.RATE_LIMIT_MAX         || '100'),
  },

  // ── WebSocket ─────────────────────────────────────────────────────────────────
  websocket: {
    port: parseInt(process.env.WS_PORT || '3001'),
    path: process.env.WS_PATH          || '/ws',
  },

  // ── Cron ─────────────────────────────────────────────────────────────────────
  cron: {
    enabled: process.env.CRON_ENABLED !== 'false',
  },

  // ── Feature flags ─────────────────────────────────────────────────────────────
  features: {
    chat:      process.env.FEATURE_CHAT      !== 'false',
    aiAgents:  process.env.FEATURE_AI_AGENTS === 'true',   // false par défaut
    analytics: process.env.FEATURE_ANALYTICS !== 'false',
  },

  // ── Logging ──────────────────────────────────────────────────────────────────
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    dir:   process.env.LOG_DIR   || 'logs',
    sql:   process.env.LOG_SQL_QUERIES === 'true',
  },
};

// ── Validation en production ──────────────────────────────────────────────────
if (config.env === 'production') {
  const required = [
    'JWT_SECRET',
    'DATABASE_URL',
    'GDL_WALLET_ADDRESS',
    'GDL_CONTRACT_ADDRESS',
    'SMTP_USER',
    'SMTP_PASS',
    'ENCRYPTION_KEY',
    'ADMIN_SECRET_KEY',
  ];
  const missing = required.filter(key => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `[DLA Registry] Variables d'environnement manquantes en production : ${missing.join(', ')}`
    );
  }

  // Avertissements valeurs par défaut non sécurisées
  if (config.jwt.secret.includes('fallback')) {
    throw new Error('[DLA Registry] JWT_SECRET non configuré — ne jamais utiliser la valeur par défaut en production.');
  }
  if (config.security.encryptionKey.includes('default')) {
    throw new Error('[DLA Registry] ENCRYPTION_KEY non configurée — ne jamais utiliser la valeur par défaut en production.');
  }

  // Info GDL au démarrage
  console.log(`[GDL] Wallet : ${config.gdl.walletAddress}`);
  console.log(`[GDL] Réseau : ${config.gdl.isTestnet ? 'BSC Testnet' : 'BSC Mainnet'} (chain ${config.gdl.chainId})`);
  console.log(`[LEVEE] Dev: ${config.levee.devRate}% | Charité: ${config.levee.charityRate}% | Net: ${config.levee.netRate()}%`);
}

module.exports = { config };
