/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║       DLA REGISTRY™ v2.2.9 — Générateur de clés .env          ║
 * ║       License Management as a Service (LMaaS)                   ║
 * ║       Backend : api.djologbaha.com (LWS cPanel)                 ║
 * ║       Frontend : dla.djologbaha.com                             ║
 * ║       Usage : node generate-keys.js                             ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

const crypto = require('crypto');
const fs     = require('fs');
const path   = require('path');

// ─── Helpers ─────────────────────────────────────────────────────────
const hex  = (n) => crypto.randomBytes(n).toString('hex');
const b64  = (n) => crypto.randomBytes(n).toString('base64');
const sep  = (t) => `\n# ${'─'.repeat(52)}\n# ${t}\n# ${'─'.repeat(52)}`;

// ─── Section 1 : APPLICATION ─────────────────────────────────────────
const section1 = `${sep('1. APPLICATION')}
NODE_ENV=production
PORT=3000
APP_NAME=DLA Registry
APP_VERSION=2.2.9
APP_URL=https://dla.djologbaha.com
API_URL=https://api.djologbaha.com
APP_SECRET=${hex(32)}
VITE_API_URL=https://api.djologbaha.com`;

// ─── Section 2 : SÉCURITÉ / JWT ──────────────────────────────────────
const section2 = `${sep('2. SÉCURITÉ / JWT / ENCRYPTION')}
JWT_SECRET=${hex(64)}
JWT_REFRESH_SECRET=${hex(64)}
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
ENCRYPTION_KEY=${hex(32)}
ENCRYPTION_IV=${hex(16)}
SESSION_SECRET=${b64(32)}
INTERNAL_API_SECRET=${hex(48)}`;

// ─── Section 3 : BASE DE DONNÉES PostgreSQL (LWS cPanel) ─────────────
const section3 = `${sep('3. BASE DE DONNÉES — PostgreSQL LWS cPanel')}
DB_HOST=localhost
DB_PORT=5432
DB_NAME=cp2558664p23_dla
DB_USER=cp2558664p23_admin
DB_PASSWORD=REPLACE_ME_STRONG_PASSWORD
DB_SCHEMA=public
DB_SSL=false
DATABASE_URL=postgresql://cp2558664p23_admin:REPLACE_ME@localhost:5432/cp2558664p23_dla`;

// ─── Section 4 : REDIS ───────────────────────────────────────────────
const section4 = `${sep('4. REDIS')}
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
REDIS_URL=redis://127.0.0.1:6379`;

// ─── Section 5 : AGENTS IA ───────────────────────────────────────────
const section5 = `${sep('5. AGENTS IA — CTO / DLA Manager / Support / Compliance')}
ANTHROPIC_API_KEY=sk-ant-REPLACE_FROM_console.anthropic.com
ANTHROPIC_MODEL=claude-haiku-4-5-20251001
ANTHROPIC_MAX_TOKENS=1000

GROQ_API_KEY=gsk_REPLACE_ME
GROQ_MODEL=llama3-8b-8192

AGENT_SYSTEM_TOKEN=${hex(32)}
AGENT_CTO_ENABLED=false
AGENT_DLA_MANAGER_ENABLED=false
AGENT_SUPPORT_ENABLED=false
AGENT_COMPLIANCE_ENABLED=false
FEATURE_AI_AGENTS=false`;

// ─── Section 6 : LICENCES (LMaaS) ────────────────────────────────────
const section6 = `${sep('6. LICENCES — LMaaS Core')}
LICENSE_SIGNING_SECRET=${hex(64)}
LICENSE_SALT=${hex(16)}
LICENSE_DEFAULT_DURATION_DAYS=365
TRIAL_DURATION_DAYS=14
MAX_ACTIVATIONS_DEFAULT=3
LICENSE_ISSUER=DLA Registry by DJOLOGBAHA™`;

// ─── Section 7 : STRIPE ──────────────────────────────────────────────
const section7 = `${sep('7. STRIPE — Paiements')}
STRIPE_PUBLIC_KEY=pk_live_REPLACE_ME
STRIPE_SECRET_KEY=sk_live_REPLACE_ME
STRIPE_WEBHOOK_SECRET=${hex(32)}
STRIPE_CURRENCY=XOF
LEVEE_RATE=0.08
LEVEE_DEV_RATE=0.05
LEVEE_CHARITY_RATE=0.03`;

// ─── Section 8 : STOCKAGE — Cloudflare R2 ────────────────────────────
const section8 = `${sep('8. STOCKAGE — Cloudflare R2 (S3-compatible)')}
R2_ACCOUNT_ID=REPLACE_ME
R2_ACCESS_KEY_ID=REPLACE_ME
R2_SECRET_ACCESS_KEY=REPLACE_ME
R2_BUCKET_NAME=djologbaha-dla
R2_ENDPOINT=https://ACCOUNT_ID.r2.cloudflarestorage.com
R2_PUBLIC_URL=https://pub-REPLACE.r2.dev`;

// ─── Section 9 : GOOGLE TRANSLATE ────────────────────────────────────
const section9 = `${sep('9. GOOGLE TRANSLATE')}
GOOGLE_TRANSLATE_API_KEY=REPLACE_FROM_console.cloud.google.com
DEFAULT_LANGUAGE=fr
SUPPORTED_LANGUAGES=fr,en,ar,sw,pt,es,zh`;

// ─── Section 10 : SMTP / EMAIL ────────────────────────────────────────
const section10 = `${sep('10. SMTP / EMAIL')}
SMTP_HOST=mail.djologbaha.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=noreply@djologbaha.com
SMTP_PASSWORD=REPLACE_ME
SMTP_FROM=DLA Registry <noreply@djologbaha.com>
SUPPORT_EMAIL=support@djologbaha.com`;

// ─── Section 11 : RÉSEAUX SOCIAUX / ADS DASHBOARD ────────────────────
const section11 = `${sep('11. RÉSEAUX SOCIAUX — Ads Dashboard')}
# LinkedIn
LINKEDIN_CLIENT_ID=REPLACE_ME
LINKEDIN_CLIENT_SECRET=REPLACE_ME
LINKEDIN_ACCESS_TOKEN=REPLACE_ME

# Twitter / X
TWITTER_API_KEY=REPLACE_ME
TWITTER_API_SECRET=REPLACE_ME
TWITTER_ACCESS_TOKEN=REPLACE_ME
TWITTER_ACCESS_SECRET=REPLACE_ME

# Facebook (Page ID: 61581590073380 — DJOLOGBAHA-AppS)
FACEBOOK_APP_ID=REPLACE_ME
FACEBOOK_APP_SECRET=REPLACE_ME
FACEBOOK_PAGE_ID=61581590073380
FACEBOOK_PAGE_ACCESS_TOKEN=REPLACE_ME

# Instagram
INSTAGRAM_ACCESS_TOKEN=REPLACE_ME
INSTAGRAM_ACCOUNT_ID=REPLACE_ME`;

// ─── Section 12 : SOCKET.IO ───────────────────────────────────────────
const section12 = `${sep('12. SOCKET.IO — Temps réel')}
SOCKET_SECRET=${hex(32)}
SOCKET_CORS_ORIGIN=https://dla.djologbaha.com
SOCKET_PING_TIMEOUT=60000
SOCKET_PING_INTERVAL=25000`;

// ─── Section 13 : SUPER ADMIN ─────────────────────────────────────────
const section13 = `${sep('13. SUPER ADMIN — Compte initial')}
SUPER_ADMIN_EMAIL=admin@djologbaha.com
SUPER_ADMIN_PASSWORD=REPLACE_ME_STRONG
SUPER_ADMIN_ROLE=SUPER_ADMIN`;

// ─── Section 14 : FEATURE FLAGS ───────────────────────────────────────
const section14 = `${sep('14. FEATURE FLAGS')}
FEATURE_ADS_DASHBOARD=true
FEATURE_SOCIAL_DIFFUSION=true
FEATURE_AI_AGENTS=false
FEATURE_STRIPE=true
FEATURE_GOOGLE_TRANSLATE=true
FEATURE_R2_STORAGE=true
FEATURE_LEVEE=true`;

// ─── Section 15 : LOGS / MONITORING ──────────────────────────────────
const section15 = `${sep('15. LOGS / MONITORING')}
LOG_LEVEL=info
LOG_FILE=logs/dla-registry.log
LOG_MAX_SIZE=10m
LOG_MAX_FILES=7d
MONITORING_SECRET=${hex(32)}
SENTRY_DSN=`;

// ─── Section 16 : CPANEL / DÉPLOIEMENT LWS ───────────────────────────
const section16 = `${sep('16. CPANEL / DÉPLOIEMENT LWS')}
CPANEL_ACCOUNT=cp2558664p23
CPANEL_DOMAIN=api.djologbaha.com
NODE_ENTRY=src/server.js
PUBLIC_HTML_PATH=public_html/dla/
DEPLOY_SECRET=${hex(32)}`;

// ─── Assemblage ───────────────────────────────────────────────────────
const fullEnv = [
  '# ╔══════════════════════════════════════════════════════════════╗',
  '# ║     DLA REGISTRY™ v2.2.9 — LMaaS — Backend + Frontend     ║',
  `# ║     Généré le : ${new Date().toLocaleString('fr-FR')}`,
  '# ║     ⚠️  NE JAMAIS COMMITTER CE FICHIER (.gitignore)         ║',
  '# ╚══════════════════════════════════════════════════════════════╝',
  section1,  section2,  section3,  section4,
  section5,  section6,  section7,  section8,
  section9,  section10, section11, section12,
  section13, section14, section15, section16,
  '\n'
].join('\n');

// ─── Console output ───────────────────────────────────────────────────
console.log('\n' + '═'.repeat(62));
console.log('   DLA REGISTRY™ v2.2.9 — LMaaS — Génération clés');
console.log('═'.repeat(62));
console.log(fullEnv);

// ─── Sauvegarde ───────────────────────────────────────────────────────
const outputFile = path.join(process.cwd(), '.env.generated');
fs.writeFileSync(outputFile, fullEnv, 'utf8');
console.log('═'.repeat(62));
console.log(`✅  Sauvegardé : ${outputFile}`);
console.log('⚠️   Renomme en .env et remplace les REPLACE_ME');
console.log('⚠️   Ajoute .env et .env.generated dans .gitignore !');
console.log('═'.repeat(62) + '\n');
