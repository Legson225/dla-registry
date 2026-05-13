const cron = require('node-cron');
const logger = require('../utils/logger');

const startScheduler = () => {
  logger.info('Starting cron scheduler...');

  // Every hour: check expiring/expired licenses
  cron.schedule('0 * * * *', async () => {
    try {
      const LicenseManagerAgent = require('../agents/LicenseManagerAgent');
      const expired = await LicenseManagerAgent.markExpiredLicenses();
      const notified = await LicenseManagerAgent.checkExpiringLicenses();
      if (expired > 0 || notified > 0) {
        logger.info(`Cron[license]: ${expired} expired, ${notified} expiry notices sent`);
      }
    } catch (err) {
      logger.error('Cron[license] error:', err.message);
    }
  });

  // Every day at 2am: cleanup old validations (keep 90 days)
  cron.schedule('0 2 * * *', async () => {
    try {
      const { Validation } = require('../models');
      const { Op } = require('sequelize');
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
      const count = await Validation.destroy({
        where: { createdAt: { [Op.lt]: ninetyDaysAgo } },
      });
      if (count > 0) logger.info(`Cron[cleanup]: deleted ${count} old validation records`);
    } catch (err) {
      logger.error('Cron[cleanup] error:', err.message);
    }
  });

  // Every day at 3am: compliance check
  cron.schedule('0 3 * * *', async () => {
    try {
      const ComplianceAgent = require('../agents/ComplianceAgent');
      await ComplianceAgent.detectAnomalies();
    } catch (err) {
      logger.error('Cron[compliance] error:', err.message);
    }
  });

  // Every 5 minutes: clear expired cache entries (Redis handles this natively via TTL)
  // We just log a heartbeat
  cron.schedule('*/5 * * * *', () => {
    logger.debug('Scheduler heartbeat');
  });

  logger.info('✅ Cron scheduler started (license, cleanup, compliance)');
};

module.exports = { startScheduler };
