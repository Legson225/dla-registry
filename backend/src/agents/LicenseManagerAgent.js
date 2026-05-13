const { License, User } = require('../models');
const { Op } = require('sequelize');
const EmailService = require('../services/EmailService');
const logger = require('../utils/logger');

class LicenseManagerAgent {
  // Check and notify expiring licenses
  static async checkExpiringLicenses() {
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const expiringLicenses = await License.findAll({
      where: {
        status: 'ACTIVE',
        expiresAt: {
          [Op.between]: [now, in30Days],
        },
      },
      include: [{ model: User, as: 'user', attributes: ['id', 'email', 'firstName'] }],
    });

    for (const license of expiringLicenses) {
      if (!license.user) continue;
      const daysLeft = Math.ceil((new Date(license.expiresAt) - now) / (1000 * 60 * 60 * 24));
      await EmailService.sendLicenseExpiring(license.user, license, daysLeft);
      logger.info(`Expiring notice sent: ${license.licenseKey} (${daysLeft}d left)`);
    }

    return expiringLicenses.length;
  }

  // Mark expired licenses
  static async markExpiredLicenses() {
    const count = await License.update(
      { status: 'EXPIRED' },
      {
        where: {
          status: 'ACTIVE',
          expiresAt: { [Op.lt]: new Date() },
        },
      }
    );
    const updated = count[0];
    if (updated > 0) {
      logger.info(`Marked ${updated} licenses as EXPIRED`);
    }
    return updated;
  }

  // Get license analytics summary
  static async getSummary() {
    const { sequelize } = require('../models');
    const summary = await License.findAll({
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['status'],
      raw: true,
    });
    return summary;
  }
}

module.exports = LicenseManagerAgent;
