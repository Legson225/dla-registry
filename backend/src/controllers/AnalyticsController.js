const AnalyticsService = require('../services/AnalyticsService');

class AnalyticsController {
  static async getDashboard(req, res, next) {
    try {
      const stats = await AnalyticsService.getDashboardStats(req.userId);
      res.json({ success: true, data: { stats } });
    } catch (err) { next(err); }
  }

  static async getRevenue(req, res, next) {
    try {
      const days = parseInt(req.query.days) || 30;
      const chart = await AnalyticsService.getRevenueChart(days);
      res.json({ success: true, data: { chart } });
    } catch (err) { next(err); }
  }

  static async getValidationTrend(req, res, next) {
    try {
      const days = parseInt(req.query.days) || 7;
      const trend = await AnalyticsService.getValidationTrend(req.params.licenseId, days);
      res.json({ success: true, data: { trend } });
    } catch (err) { next(err); }
  }

  static async getTopProducts(req, res, next) {
    try {
      const limit = parseInt(req.query.limit) || 5;
      const products = await AnalyticsService.getTopProducts(req.userId, limit);
      res.json({ success: true, data: { products } });
    } catch (err) { next(err); }
  }
}

module.exports = AnalyticsController;
