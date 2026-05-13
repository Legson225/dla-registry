const UserService = require('../services/UserService');
const LicenseService = require('../services/LicenseService');
const AnalyticsService = require('../services/AnalyticsService');
const { User, License, Payment, AuditLog } = require('../models');
const { NotFoundError, AppError } = require('../utils/errors');
const cache = require('../utils/cache');

// KKiaPay — endpoint automatique selon l'environnement
const KKIAPAY_API = process.env.NODE_ENV === 'production'
  ? 'https://api.kkiapay.me/api/v1'
  : 'https://api-sandbox.kkiapay.me/api/v1';

class AdminController {
  static async getDashboard(req, res, next) {
    try {
      const stats = await AnalyticsService.getDashboardStats(null);
      res.json({ success: true, data: { stats } });
    } catch (err) { next(err); }
  }

  static async listUsers(req, res, next) {
    try {
      const { count, rows } = await UserService.adminList(req.query);
      res.json({ success: true, data: { users: rows, total: count } });
    } catch (err) { next(err); }
  }

  static async getUser(req, res, next) {
    try {
      const user = await User.findByPk(req.params.id, {
        attributes: { exclude: ['password', 'refreshToken'] },
        include: [
          { model: License, as: 'licenses', limit: 10 },
        ],
      });
      if (!user) throw new NotFoundError('User');
      res.json({ success: true, data: { user } });
    } catch (err) { next(err); }
  }

  static async updateUser(req, res, next) {
    try {
      const { role, tier, isActive } = req.body;
      const user = await User.findByPk(req.params.id);
      if (!user) throw new NotFoundError('User');
      await user.update({ role, tier, isActive });
      await cache.del(`user:${user.id}`);
      res.json({ success: true, data: { user } });
    } catch (err) { next(err); }
  }

  static async listLicenses(req, res, next) {
    try {
      const { page = 1, limit = 20, status, tier } = req.query;
      const where = {};
      if (status) where.status = status;
      if (tier) where.tier = tier;
      const { count, rows } = await License.findAndCountAll({
        where,
        include: [{ model: User, as: 'user', attributes: ['id', 'email', 'firstName', 'lastName'] }],
        order: [['createdAt', 'DESC']],
        limit: Math.min(limit, 100),
        offset: (page - 1) * limit,
      });
      res.json({ success: true, data: { licenses: rows, total: count } });
    } catch (err) { next(err); }
  }

  static async getRevenueStats(req, res, next) {
    try {
      const { Op } = require('sequelize');
      const { sequelize } = require('../models');
      const days = parseInt(req.query.days) || 30;
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

      const [revenue, chart] = await Promise.all([
        Payment.findOne({
          where: { status: 'COMPLETED', createdAt: { [Op.gte]: since } },
          attributes: [
            [sequelize.fn('SUM', sequelize.col('amount')), 'total'],
            [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
          ],
          raw: true,
        }),
        AnalyticsService.getRevenueChart(days),
      ]);

      res.json({
        success: true,
        data: {
          totalRevenue: (revenue?.total || 0) / 100,
          transactionCount: parseInt(revenue?.count || 0),
          chart,
        },
      });
    } catch (err) { next(err); }
  }

  static async getAuditLogs(req, res, next) {
    try {
      const { page = 1, limit = 50, userId, action } = req.query;
      const where = {};
      if (userId) where.userId = userId;
      if (action) where.action = action;
      const { count, rows } = await AuditLog.findAndCountAll({
        where,
        include: [{ model: User, as: 'user', attributes: ['id', 'email'], required: false }],
        order: [['createdAt', 'DESC']],
        limit: Math.min(limit, 200),
        offset: (page - 1) * limit,
      });
      res.json({ success: true, data: { logs: rows, total: count } });
    } catch (err) { next(err); }
  }


  // ─────────────────────────────────────────────
  //  REMBOURSEMENTS
  // ─────────────────────────────────────────────

  /**
   * POST /admin/refunds
   * Rembourse un paiement Stripe (carte bancaire).
   * Body : { paymentId, amount?, reason?, gateway }
   */
  static async processStripeRefund(req, res, next) {
    try {
      const { paymentId, amount, reason } = req.body;

      if (!paymentId) {
        return res.status(400).json({ success: false, error: { message: 'paymentId est requis' } });
      }

      // Init Stripe au moment de l'appel (clé disponible après dotenv)
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

      // Construire les params Stripe
      const params = {
        // Accepte payment_intent (pi_) ou charge (ch_)
        ...(paymentId.startsWith('ch_') ? { charge: paymentId } : { payment_intent: paymentId }),
        ...(reason && { reason: 'requested_by_customer' }), // valeur enum Stripe
        ...(amount && { amount: Math.round(amount) }),       // déjà en centimes côté frontend
      };

      const refund = await stripe.refunds.create(params);

      // Tracer dans AuditLog
      await AuditLog.create({
        userId:  req.user.id,
        action:  'ADMIN_REFUND_STRIPE',
        details: JSON.stringify({ paymentId, amount, reason, refundId: refund.id }),
        ip:      req.ip,
      }).catch(() => {}); // non bloquant

      res.json({
        success: true,
        data: {
          refundId: refund.id,
          status:   refund.status,
          amount:   refund.amount,
          currency: refund.currency,
          gateway:  'stripe',
        },
      });
    } catch (err) {
      // Erreurs Stripe structurées
      if (err.type?.startsWith('Stripe')) {
        return res.status(400).json({ success: false, error: { message: err.message, code: err.code } });
      }
      next(err);
    }
  }

  /**
   * POST /admin/refunds/kkiapay
   * Rembourse une transaction KKiaPay (Mobile Money).
   * Body : { paymentId, amount?, reason?, gateway }
   */
  static async processKkiapayRefund(req, res, next) {
    try {
      const { paymentId, amount, reason } = req.body;

      if (!paymentId) {
        return res.status(400).json({ success: false, error: { message: 'paymentId est requis' } });
      }

      const privateKey = process.env.KKIAPAY_PRIVATE_KEY;
      const secretKey  = process.env.KKIAPAY_SECRET_KEY;

      if (!privateKey || !secretKey) {
        return res.status(503).json({
          success: false,
          error:   { message: 'KKiaPay non configuré — vérifiez KKIAPAY_PRIVATE_KEY et KKIAPAY_SECRET_KEY dans .env' },
        });
      }

      // Appel à l'API KKiaPay (Node 18+ fetch natif)
      const body = {
        transactionId: paymentId,
        ...(amount && { amount: Math.round(amount) }), // FCFA entiers
        ...(reason && { reason }),
      };

      const response = await fetch(`${KKIAPAY_API}/transactions/refund`, {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'x-private-key': privateKey,
          'x-secret-key':  secretKey,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        return res.status(response.status).json({
          success: false,
          error:   { message: data.message || 'Erreur KKiaPay', code: data.code },
        });
      }

      // Tracer dans AuditLog
      await AuditLog.create({
        userId:  req.user.id,
        action:  'ADMIN_REFUND_KKIAPAY',
        details: JSON.stringify({ paymentId, amount, reason, response: data }),
        ip:      req.ip,
      }).catch(() => {}); // non bloquant

      res.json({
        success: true,
        data: {
          transactionId: data.transactionId || paymentId,
          status:        data.status || 'REFUNDED',
          amount:        data.amount || amount,
          currency:      'XOF',
          gateway:       'kkiapay',
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async flushCache(req, res, next) {
    try {
      await cache.flush('*');
      res.json({ success: true, message: 'Cache cleared' });
    } catch (err) { next(err); }
  }
}

module.exports = AdminController;
