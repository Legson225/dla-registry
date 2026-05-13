const { User, License, Payment, Validation } = require('../models');
const { sequelize } = require('../models');
const { Op } = require('sequelize');
const cache = require('../utils/cache');
const { CACHE_TTL } = require('../utils/constants');

class AnalyticsService {
  static async getDashboardStats(userId = null) {
    const cacheKey = `analytics:dashboard:${userId || 'global'}`;
    return cache.getOrSet(cacheKey, async () => {
      const where = userId ? { userId } : {};
      const now = new Date();
      const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

      const [
        totalLicenses,
        activeLicenses,
        totalValidations,
        recentValidations,
      ] = await Promise.all([
        License.count({ where }),
        License.count({ where: { ...where, status: 'ACTIVE' } }),
        Validation.count(),
        Validation.count({ where: { createdAt: { [Op.gte]: thirtyDaysAgo } } }),
      ]);

      let adminStats = {};
      if (!userId) {
        const [totalUsers, revenue] = await Promise.all([
          User.count(),
          Payment.sum('amount', { where: { status: 'COMPLETED' } }),
        ]);
        adminStats = { totalUsers, totalRevenue: (revenue || 0) / 100 };
      }

      return {
        totalLicenses,
        activeLicenses,
        totalValidations,
        recentValidations,
        ...adminStats,
        generatedAt: now.toISOString(),
      };
    }, CACHE_TTL.ANALYTICS);
  }

  static async getRevenueChart(days = 30) {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const payments = await Payment.findAll({
      where: {
        status: 'COMPLETED',
        createdAt: { [Op.gte]: since },
      },
      attributes: [
        [sequelize.fn('DATE', sequelize.col('createdAt')), 'date'],
        [sequelize.fn('SUM', sequelize.col('amount')), 'total'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: [sequelize.fn('DATE', sequelize.col('createdAt'))],
      order: [[sequelize.fn('DATE', sequelize.col('createdAt')), 'ASC']],
      raw: true,
    });

    return payments.map(p => ({
      date: p.date,
      revenue: (p.total || 0) / 100,
      transactions: parseInt(p.count),
    }));
  }

  static async getValidationTrend(licenseId, days = 7) {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const where = { createdAt: { [Op.gte]: since } };
    if (licenseId) where.licenseId = licenseId;

    return Validation.findAll({
      where,
      attributes: [
        [sequelize.fn('DATE', sequelize.col('createdAt')), 'date'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'total'],
        [sequelize.fn('SUM', sequelize.literal('CASE WHEN "isValid" = true THEN 1 ELSE 0 END')), 'valid'],
      ],
      group: [sequelize.fn('DATE', sequelize.col('createdAt'))],
      order: [[sequelize.fn('DATE', sequelize.col('createdAt')), 'ASC']],
      raw: true,
    });
  }

  static async getTopProducts(userId, limit = 5) {
    const where = userId ? { userId } : {};
    return License.findAll({
      where,
      attributes: [
        'productName',
        [sequelize.fn('COUNT', sequelize.col('License.id')), 'count'],
      ],
      group: ['productName'],
      order: [[sequelize.fn('COUNT', sequelize.col('License.id')), 'DESC']],
      limit,
      raw: true,
    });
  }
}

module.exports = AnalyticsService;
