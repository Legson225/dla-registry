// src/services/DecisionService.js
// DLA Registry — Moteur de décision IA + escalade super admin

const agentOrchestrator = require('../agents/AgentOrchestrator');
const emailService      = require('./EmailService');
const logger            = require('../utils/logger');

// Seuils d'approbation automatique vs escalade
const AUTO_APPROVE_RULES = {
  LOW:    ['OPERATIONAL', 'MARKETING'],        // Toujours auto
  MEDIUM: ['OPERATIONAL', 'MARKETING', 'LEGAL'], // Auto si impact MINIMAL
  HIGH:   [],                                  // Toujours escalade
  CRITICAL: [],                                // Toujours escalade + alerte immédiate
};

class DecisionService {

  // ── Créer et enregistrer une décision IA ─────────────────
  async createDecision({
    agentType, agentName, category, title, description,
    reasoning, priority = 'MEDIUM', impact = 'MODERATE',
    payload = {}, scheduledFor = null,
    affectedUserId = null, tags = [],
  }) {
    const { Decision } = require('../models');

    const requiresApproval = this._requiresApproval(priority, impact, category);

    const decision = await Decision.create({
      agentType, agentName, category, title, description,
      reasoning, priority, impact, payload,
      requiresApproval,
      status: requiresApproval ? 'PENDING' : 'AUTO',
      scheduledFor,
      affectedUserId,
      tags,
    });

    logger.info(`🤖 Décision créée [${agentType}] ${title} — ${requiresApproval ? 'ESCALADE ADMIN' : 'AUTO'}`);

    if (requiresApproval) {
      await this._escalateToAdmin(decision);
    } else {
      // Exécution immédiate pour les décisions automatiques
      setImmediate(() => this._executeDecision(decision));
    }

    return decision;
  }

  // ── Approbation par le super admin ───────────────────────
  async approve(decisionId, adminId, comment = '') {
    const { Decision } = require('../models');
    const decision = await Decision.findByPk(decisionId);
    if (!decision) throw new Error('Décision introuvable');
    if (decision.status !== 'PENDING') throw new Error(`Décision déjà ${decision.status}`);

    await decision.update({
      status:       'APPROVED',
      approvedBy:   adminId,
      approvedAt:   new Date(),
      adminComment: comment,
    });

    logger.info(`✅ Décision approuvée par admin: ${decision.title}`);
    await this._executeDecision(decision);
    return decision;
  }

  // ── Rejet par le super admin ──────────────────────────────
  async reject(decisionId, adminId, comment = '') {
    const { Decision } = require('../models');
    const decision = await Decision.findByPk(decisionId);
    if (!decision) throw new Error('Décision introuvable');

    await decision.update({
      status:       'REJECTED',
      approvedBy:   adminId,
      approvedAt:   new Date(),
      adminComment: comment,
    });

    logger.info(`❌ Décision rejetée par admin: ${decision.title}`);

    // Notifie l'agent du rejet
    await this._notifyAgentRejection(decision, comment);
    return decision;
  }

  // ── Exécution d'une décision ──────────────────────────────
  async _executeDecision(decision) {
    const { Decision } = require('../models');
    try {
      await decision.update({ status: 'EXECUTING', executedAt: new Date() });

      const result = await this._dispatchExecution(decision);

      await decision.update({ status: 'COMPLETED', result });
      logger.info(`✅ Décision exécutée: ${decision.title}`);

    } catch (err) {
      await decision.update({ status: 'FAILED', result: { error: err.message } });
      logger.error(`❌ Décision échouée: ${decision.title} — ${err.message}`);
    }
  }

  // ── Dispatch vers le bon exécuteur ───────────────────────
  async _dispatchExecution(decision) {
    const { category, payload } = decision;

    switch (category) {
      case 'USER_ACTION':   return this._executeUserAction(payload);
      case 'LICENSE':       return this._executeLicenseAction(payload);
      case 'MARKETING':     return this._executeMarketingAction(payload);
      case 'FINANCE':       return this._executeFinanceAction(payload);
      case 'SECURITY':      return this._executeSecurityAction(payload);
      case 'OPERATIONAL':   return this._executeOperationalAction(payload);
      default:              return { executed: true, category, note: 'Action enregistrée' };
    }
  }

  async _executeUserAction(payload) {
    if (!payload.userId || !payload.action) return { skipped: true };
    const { User } = require('../models');
    const user = await User.findByPk(payload.userId);
    if (!user) return { error: 'User not found' };
    if (payload.action === 'UPGRADE_TIER') await user.update({ tier: payload.newTier });
    if (payload.action === 'SUSPEND')      await user.update({ isActive: false });
    if (payload.action === 'REACTIVATE')   await user.update({ isActive: true });
    return { userId: payload.userId, action: payload.action, executed: true };
  }

  async _executeLicenseAction(payload) {
    if (!payload.licenseId || !payload.action) return { skipped: true };
    const { License } = require('../models');
    const license = await License.findByPk(payload.licenseId);
    if (!license) return { error: 'License not found' };
    if (payload.action === 'REVOKE')  await license.update({ status: 'REVOKED' });
    if (payload.action === 'SUSPEND') await license.update({ status: 'SUSPENDED' });
    if (payload.action === 'EXTEND')  await license.update({ expiresAt: payload.newExpiry });
    return { licenseId: payload.licenseId, action: payload.action, executed: true };
  }

  async _executeMarketingAction(payload) {
    logger.info(`📣 Action marketing: ${payload.campaignName || 'Campagne IA'}`);
    return { executed: true, campaign: payload.campaignName };
  }

  async _executeFinanceAction(payload) {
    logger.info(`💰 Action finance: ${payload.action}`);
    return { executed: true, action: payload.action };
  }

  async _executeSecurityAction(payload) {
    logger.warn(`🔒 Action sécurité: ${payload.action} — ${payload.reason}`);
    if (payload.action === 'BLOCK_IP' && payload.ip) {
      logger.warn(`🚫 IP bloquée: ${payload.ip}`);
    }
    return { executed: true, action: payload.action };
  }

  async _executeOperationalAction(payload) {
    return { executed: true, operation: payload.operation };
  }

  // ── Escalade vers super admin ─────────────────────────────
  async _escalateToAdmin(decision) {
    try {
      const { User } = require('../models');
      const admins = await User.findAll({
        where: { role: 'SUPER_ADMIN', isActive: true },
        attributes: ['email', 'firstName'],
      });

      await decision.update({ escalatedAt: new Date(), notifiedAdmin: true });

      const priorityEmoji = { LOW: '🔵', MEDIUM: '🟡', HIGH: '🟠', CRITICAL: '🔴' };
      const emoji = priorityEmoji[decision.priority] || '🟡';

      for (const admin of admins) {
        await emailService.send({
          to:      admin.email,
          subject: `${emoji} [DLA Registry] Décision IA requiert votre approbation — ${decision.title}`,
          html: `
<div style="font-family:'Segoe UI',sans-serif;background:#1e293b;padding:32px;border-radius:12px;color:#e2e8f0;max-width:600px">
  <div style="text-align:center;margin-bottom:24px">
    <div style="color:#d4a017;font-size:20px;font-weight:800">🏛 DLA Registry — Centre de Décision IA</div>
  </div>
  <div style="background:#0f172a;border:1px solid ${decision.priority === 'CRITICAL' ? '#ef4444' : '#f59e0b'}44;border-radius:8px;padding:20px;margin-bottom:20px">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px">
      <span style="font-size:20px">${emoji}</span>
      <span style="color:${decision.priority === 'CRITICAL' ? '#ef4444' : '#f59e0b'};font-weight:700;font-size:14px">${decision.priority} — ${decision.category}</span>
    </div>
    <h2 style="color:white;font-size:18px;margin:0 0 8px">${decision.title}</h2>
    <p style="color:#94a3b8;font-size:14px;line-height:1.6;margin:0">${decision.description}</p>
  </div>
  <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:16px;margin-bottom:20px">
    <p style="color:#64748b;font-size:12px;margin:0 0 6px;text-transform:uppercase;letter-spacing:0.08em">Raisonnement de l'Agent ${decision.agentName}</p>
    <p style="color:#e2e8f0;font-size:13px;line-height:1.6;margin:0">${decision.reasoning || 'Décision basée sur l\'analyse des données de la plateforme.'}</p>
  </div>
  <div style="display:flex;gap:12px">
    <a href="${process.env.APP_URL || 'http://localhost:5173'}/admin/decisions/${decision.id}?action=approve"
       style="flex:1;display:block;background:#10b981;color:white;padding:12px;border-radius:8px;text-decoration:none;font-weight:600;text-align:center">
      ✅ Approuver
    </a>
    <a href="${process.env.APP_URL || 'http://localhost:5173'}/admin/decisions/${decision.id}?action=reject"
       style="flex:1;display:block;background:#ef4444;color:white;padding:12px;border-radius:8px;text-decoration:none;font-weight:600;text-align:center">
      ❌ Rejeter
    </a>
  </div>
  <p style="color:#475569;font-size:12px;text-align:center;margin-top:20px">
    Décision générée automatiquement par l'Agent IA — DLA Registry v2.2.9
  </p>
</div>`,
        });
      }

      logger.info(`📧 Escalade admin envoyée pour: ${decision.title}`);
    } catch (err) {
      logger.error('Escalade admin error:', err.message);
    }
  }

  async _notifyAgentRejection(decision, comment) {
    logger.info(`🔄 Agent ${decision.agentType} notifié du rejet: ${decision.title} — ${comment}`);
  }

  // ── Règles d'approbation automatique ─────────────────────
  _requiresApproval(priority, impact, category) {
    if (priority === 'CRITICAL') return true;
    if (priority === 'HIGH')     return true;
    if (impact === 'MAJOR')      return true;
    if (impact === 'SIGNIFICANT' && priority !== 'LOW') return true;
    return false;
  }

  // ── Statistiques des décisions ────────────────────────────
  async getStats() {
    const { Decision } = require('../models');
    const { Op } = require('sequelize');
    const since30days = new Date(Date.now() - 30 * 24 * 3600 * 1000);

    const [total, pending, completed, rejected, byAgent] = await Promise.all([
      Decision.count({ where: { createdAt: { [Op.gte]: since30days } } }),
      Decision.count({ where: { status: 'PENDING' } }),
      Decision.count({ where: { status: 'COMPLETED', createdAt: { [Op.gte]: since30days } } }),
      Decision.count({ where: { status: 'REJECTED', createdAt: { [Op.gte]: since30days } } }),
      Decision.findAll({
        where: { createdAt: { [Op.gte]: since30days } },
        attributes: ['agentType', [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']],
        group: ['agentType'],
        raw: true,
      }),
    ]);

    return { total, pending, completed, rejected, byAgent };
  }
}

module.exports = new DecisionService();
