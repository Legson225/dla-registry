// ─── DLA REGISTRY v2.2.9 — Server (migré GDL) ───────────────────────────────
// Paiements : Stripe + KkiaPay → DJOLOG (GDL) BNB Smart Chain

const express     = require('express');
const http        = require('http');
const compression = require('compression');
const { config }  = require('./config');
const { testConnection }  = require('./config/database');
const { corsMiddleware, helmetMiddleware, sanitizeInput, securityHeaders } = require('./middleware/security.middleware');
const { errorHandler, errorConverter, notFoundHandler } = require('./middleware/errorHandler.middleware');
const { chooseLogger }    = require('./middleware/logger.middleware');
const { globalRateLimiter } = require('./middleware/rateLimiter.middleware');
const { initializeWebSocket } = require('./websocket/server');
const { startScheduler }  = require('./jobs/scheduler');
const { startAutonomyScheduler } = require('./jobs/autonomyScheduler');
const marketingScheduler  = require('./agents/MarketingCampaignScheduler');
const routes              = require('./routes');
const autonomyRoutes      = require('./routes/autonomy.routes');
const campaignRoutes      = require('./routes/campaign.routes');
const adsRoutes           = require('./routes/ads.routes');
const logger              = require('./utils/logger');

// GDL Payment Service (Stripe + KkiaPay supprimés)
const GDLPaymentService   = require('./services/GDLPaymentService');

const app    = express();
const server = http.createServer(app);

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(securityHeaders);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(sanitizeInput);
app.use(compression());
app.use(chooseLogger());

if (config.env !== 'test') {
  app.use(globalRateLimiter);
}

// ── Routes ────────────────────────────────────────────────────────────────────
// Health check — inclut infos GDL
app.get('/health', (req, res) => {
  const gdlInfo = GDLPaymentService.getPlanPrices();
  res.json({
    status:      'OK',
    timestamp:   new Date().toISOString(),
    environment: config.env,
    version:     '2.2.9',
    uptime:      process.uptime(),
    ecosystem:   'DJOLOGBAHA™',
    payment: {
      gateway:  'GDL — DJOLOG BEP-20',
      network:  gdlInfo.network,
      chainId:  gdlInfo.chainId,
      wallet:   gdlInfo.wallet,
      levee: {
        dev:     gdlInfo.levee?.dev,
        charity: gdlInfo.levee?.charity,
      },
    },
    _removed: ['stripe', 'kkiapay', 'sendgrid'],
  });
});

app.use('/api/v1', routes);
app.use('/api/v1/autonomy',  autonomyRoutes);
app.use('/api/v1/campaigns', campaignRoutes);
app.use('/api/v1/ads',       adsRoutes);

app.use(notFoundHandler);
app.use(errorConverter);
app.use(errorHandler);

// ── Démarrage ─────────────────────────────────────────────────────────────────
const startServer = async () => {
  try {
    logger.info('Test de connexion base de données...');
    await testConnection();

    // Vérification GDL au démarrage
    const gdlPlans = GDLPaymentService.getPlanPrices();
    logger.info(`[GDL] Wallet de réception : ${gdlPlans.wallet}`);
    logger.info(`[GDL] Réseau : ${gdlPlans.network} (chain ${gdlPlans.chainId})`);
    logger.info(`[LEVEE] Dev: ${gdlPlans.levee?.dev} | Charité: ${gdlPlans.levee?.charity}`);

    if (config.features.chat) {
      logger.info('Initialisation WebSocket...');
      initializeWebSocket(server);
    }

    if (config.cron.enabled) {
      logger.info('Démarrage des schedulers...');
      startScheduler();
      startAutonomyScheduler();
      marketingScheduler.start();

      // Scheduler d'expiration des licences (toutes les heures)
      const cron = require('node-cron');
      const LicenseService = require('./services/LicenseService');
      cron.schedule('0 * * * *', async () => {
        try {
          const expired = await LicenseService.autoExpireLicenses();
          if (expired > 0) logger.info(`[CRON] ${expired} licence(s) expirée(s) automatiquement`);
        } catch (err) {
          logger.error('[CRON] Erreur expiration licences:', err.message);
        }
      });

      // Scheduler vérification abonnements GDL expirés (toutes les heures)
      cron.schedule('30 * * * *', async () => {
        try {
          const expired = await GDLPaymentService.checkAndExpireSubscriptions();
          if (expired > 0) logger.info(`[CRON] ${expired} abonnement(s) GDL expiré(s)`);
        } catch (err) {
          logger.error('[CRON] Erreur expiration abonnements GDL:', err.message);
        }
      });
    }

    server.listen(config.port, () => {
      logger.info(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🚀 DLA Registry v2.2.9 - Server Started                    ║
║   🪙 Paiements : DJOLOG (GDL) — BNB Smart Chain              ║
║                                                               ║
║   Environment: ${(config.env || '').padEnd(44)}║
║   Port:        ${(config.port || '').toString().padEnd(44)}║
║   Frontend:    ${(config.app.frontendUrl || '').padEnd(44)}║
║                                                               ║
║   Health:  http://localhost:${config.port}/health             ║
║   API:     http://localhost:${config.port}/api/v1             ║
║                                                               ║
║   GDL Wallet:                                                 ║
║   ${(process.env.GDL_WALLET_ADDRESS || 'NON CONFIGURÉ').padEnd(61)}║
║                                                               ║
║   LEVEE DJOLOGBAHA™ : 2% dev + 1% charité                    ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
      `);
    });

  } catch (error) {
    logger.error('Échec du démarrage du serveur:', error);
    process.exit(1);
  }
};

// ── Arrêt propre ──────────────────────────────────────────────────────────────
const gracefulShutdown = (signal) => {
  logger.info(`Signal ${signal} reçu — arrêt gracieux...`);
  marketingScheduler.stop();
  server.close(() => {
    logger.info('Serveur fermé proprement.');
    process.exit(0);
  });
  setTimeout(() => {
    logger.error('Arrêt forcé après timeout (10s)');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT',  () => gracefulShutdown('SIGINT'));
process.on('uncaughtException',   (err) => { logger.error('uncaughtException:',   err); process.exit(1); });
process.on('unhandledRejection',  (r, p) => { logger.error('unhandledRejection:', p, 'reason:', r); });

startServer();

module.exports = app;
