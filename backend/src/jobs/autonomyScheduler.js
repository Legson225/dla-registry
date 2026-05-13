// src/jobs/autonomyScheduler.js
// DLA Registry — Scheduler d'autonomie sur 4 ans
// Tous les jobs automatiques des agents IA

const cron           = require('node-cron');
const autonomyEngine = require('../services/AutonomyEngine');
const logger         = require('../utils/logger');

function startAutonomyScheduler() {
  logger.info('🤖 ===== AUTONOMY SCHEDULER DÉMARRÉ =====');
  logger.info('🤖 DLA Registry fonctionne en mode autonome IA');
  logger.info('🤖 Supervisé par : Super Admin DJOLOGBAHA');

  // ── Toutes les 30 min : Scan sécurité CTO ────────────────
  cron.schedule('*/30 * * * *', async () => {
    try { await autonomyEngine.runCTOSecurityScan(); }
    catch (e) { logger.error('CTO scan cron error:', e.message); }
  });

  // ── Toutes les heures : Revue financière CFO ─────────────
  cron.schedule('0 * * * *', async () => {
    try { await autonomyEngine.runCFOFinancialReview(); }
    catch (e) { logger.error('CFO review cron error:', e.message); }
  });

  // ── Tous les jours à 7h : Rapport Directeur ──────────────
  cron.schedule('0 7 * * *', async () => {
    try { await autonomyEngine.runDailyDirectorReport(); }
    catch (e) { logger.error('Director report cron error:', e.message); }
  });

  // ── Tous les jours à 9h : Support client CSO ─────────────
  cron.schedule('0 9 * * *', async () => {
    try { await autonomyEngine.runCSOSupportAnalysis(); }
    catch (e) { logger.error('CSO analysis cron error:', e.message); }
  });

  // ── Tous les jours à 10h : Marketing CMO ─────────────────
  cron.schedule('0 10 * * *', async () => {
    try { await autonomyEngine.runCMOGrowthAnalysis(); }
    catch (e) { logger.error('CMO analysis cron error:', e.message); }
  });

  // ── Tous les lundis à 8h : Rapport hebdo super admin ─────
  cron.schedule('0 8 * * 1', async () => {
    try { await autonomyEngine.sendWeeklyAdminReport(); }
    catch (e) { logger.error('Weekly report cron error:', e.message); }
  });

  logger.info('✅ Autonomy Scheduler — 6 jobs actifs');
  logger.info('   ├ CTO Sécurité    : toutes les 30 min');
  logger.info('   ├ CFO Finance     : toutes les heures');
  logger.info('   ├ Directeur       : tous les jours à 7h');
  logger.info('   ├ CSO Support     : tous les jours à 9h');
  logger.info('   ├ CMO Marketing   : tous les jours à 10h');
  logger.info('   └ Rapport admin   : tous les lundis à 8h');
}

module.exports = { startAutonomyScheduler };
