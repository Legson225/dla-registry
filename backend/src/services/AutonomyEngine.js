// src/services/AutonomyEngine.js
// DLA Registry — Moteur d'autonomie centrale (4 ans de gestion IA)
// Coordonne tous les agents départementaux

const agentOrchestrator = require('../agents/AgentOrchestrator');
const decisionService   = require('./DecisionService');
const emailService      = require('./EmailService');
const logger            = require('../utils/logger');

class AutonomyEngine {
  constructor() {
    this.isRunning = false;
    this.startedAt = null;
    this.cycleCount = 0;
  }

  // ══════════════════════════════════════════════════════════
  // DIRECTEUR IA — Coordination globale quotidienne
  // ══════════════════════════════════════════════════════════

  async runDailyDirectorReport() {
    logger.info('👔 DIRECTEUR IA — Rapport quotidien démarré');
    try {
      const metrics = await this._gatherPlatformMetrics();

      const prompt = `Tu es le Directeur IA de DLA Registry v2.2.9, plateforme LMaaS de DJOLOGBAHA.
      
Voici les métriques de la plateforme aujourd'hui :
${JSON.stringify(metrics, null, 2)}

En tant que Directeur, analyse ces données et génère :
1. Un rapport exécutif (3 paragraphes max)
2. Les 3 priorités du jour pour la plateforme
3. Les décisions à prendre (format JSON : [{title, category, priority, description, requiresAdminApproval}])
4. Un score de santé de la plateforme (0-100)

Réponds en JSON : { executiveReport, priorities, decisions, healthScore }`;

      const response = await agentOrchestrator.sendMessage('GENERAL', prompt, null, {});

      let report = {};
      try {
        const clean = response.content.replace(/```json|```/g, '').trim();
        report = JSON.parse(clean);
      } catch {
        report = { executiveReport: response.content, priorities: [], decisions: [], healthScore: 75 };
      }

      // Enregistre les décisions suggérées par le Directeur
      for (const dec of (report.decisions || [])) {
        await decisionService.createDecision({
          agentType:  'DIRECTOR',
          agentName:  'Directeur IA',
          category:   dec.category || 'STRATEGIC',
          title:      dec.title,
          description: dec.description,
          reasoning:  dec.reasoning || 'Analyse quotidienne du Directeur IA',
          priority:   dec.priority || 'MEDIUM',
          impact:     dec.impact || 'MODERATE',
          payload:    dec,
        });
      }

      logger.info(`👔 Rapport Directeur — Score santé: ${report.healthScore}/100 | ${(report.decisions || []).length} décisions`);
      return report;

    } catch (err) {
      logger.error('Directeur IA error:', err.message);
    }
  }

  // ══════════════════════════════════════════════════════════
  // CTO IA — Surveillance technique & sécurité
  // ══════════════════════════════════════════════════════════

  async runCTOSecurityScan() {
    logger.info('🔧 CTO IA — Scan sécurité et technique');
    try {
      const { User, License, AuditLog } = require('../models');
      const { Op } = require('sequelize');
      const since1h = new Date(Date.now() - 3600 * 1000);

      // Détection d'anomalies
      const [failedLogins, suspiciousValidations, recentErrors] = await Promise.all([
        AuditLog.count({ where: { action: 'LOGIN_FAILED', createdAt: { [Op.gte]: since1h } } }),
        License.count({ where: { currentActivations: { [Op.gt]: 10 }, updatedAt: { [Op.gte]: since1h } } }),
        AuditLog.count({ where: { status: 'FAILURE', createdAt: { [Op.gte]: since1h } } }),
      ]);

      // Seuils d'alerte
      if (failedLogins > 50) {
        await decisionService.createDecision({
          agentType:   'CTO',
          agentName:   'CTO IA',
          category:    'SECURITY',
          title:       `🚨 Attaque par force brute détectée — ${failedLogins} tentatives/heure`,
          description: `Le CTO IA a détecté ${failedLogins} tentatives de connexion échouées en 1 heure. Activation du rate limiting renforcé recommandée.`,
          reasoning:   'Seuil de sécurité dépassé (50 échecs/heure). Risque élevé d\'attaque par force brute.',
          priority:    'CRITICAL',
          impact:      'MAJOR',
          payload:     { failedLogins, action: 'ENHANCE_RATE_LIMIT', threshold: 50 },
        });
      }

      if (suspiciousValidations > 5) {
        await decisionService.createDecision({
          agentType:   'CTO',
          agentName:   'CTO IA',
          category:    'SECURITY',
          title:       `⚠️ Activations de licences suspectes détectées`,
          description: `${suspiciousValidations} licences avec plus de 10 activations en 1 heure. Possible partage de clé illégal.`,
          reasoning:   'Activations anormalement élevées — possible usage frauduleux des licences.',
          priority:    'HIGH',
          impact:      'SIGNIFICANT',
          payload:     { suspiciousValidations, action: 'AUDIT_LICENSES' },
        });
      }

      logger.info(`🔧 CTO scan — Logins échoués: ${failedLogins} | Validations suspectes: ${suspiciousValidations}`);
      return { failedLogins, suspiciousValidations, recentErrors };

    } catch (err) {
      logger.error('CTO IA error:', err.message);
    }
  }

  // ══════════════════════════════════════════════════════════
  // CFO IA — Surveillance financière quotidienne
  // ══════════════════════════════════════════════════════════

  async runCFOFinancialReview() {
    logger.info('💰 CFO IA — Revue financière quotidienne');
    try {
      const { User, License } = require('../models');
      const { Op } = require('sequelize');
      const today    = new Date(); today.setHours(0,0,0,0);
      const in30days = new Date(Date.now() + 30 * 24 * 3600 * 1000);

      const [freeUsers, premiumUsers, enterpriseUsers, expiringLicenses] = await Promise.all([
        User.count({ where: { tier: 'FREE',       isActive: true } }),
        User.count({ where: { tier: 'PREMIUM',    isActive: true } }),
        User.count({ where: { tier: 'ENTERPRISE', isActive: true } }),
        License.count({ where: { status: 'ACTIVE', expiresAt: { [Op.between]: [today, in30days] } } }),
      ]);

      const estimatedMRR = (premiumUsers * 29) + (enterpriseUsers * 99);
      const conversionRate = freeUsers > 0 ? ((premiumUsers + enterpriseUsers) / (freeUsers + premiumUsers + enterpriseUsers) * 100).toFixed(1) : 0;

      // Si trop de licences expirent sans renouvellement
      if (expiringLicenses > 10) {
        await decisionService.createDecision({
          agentType:   'CFO',
          agentName:   'CFO IA',
          category:    'FINANCE',
          title:       `💰 ${expiringLicenses} licences expirent dans 30 jours — Action renouvellement requise`,
          description: `Le CFO IA recommande une campagne de renouvellement urgente pour les ${expiringLicenses} licences qui expirent prochainement. Impact estimé sur les revenus : ${expiringLicenses * 29}€/mois minimum.`,
          reasoning:   `Taux de renouvellement à risque. MRR actuel: ${estimatedMRR}€. Prévention de churn nécessaire.`,
          priority:    'HIGH',
          impact:      'SIGNIFICANT',
          payload:     { expiringLicenses, estimatedRevenueLoss: expiringLicenses * 29, action: 'RENEWAL_CAMPAIGN' },
        });
      }

      // Rapport mensuel si 1er du mois
      if (new Date().getDate() === 1) {
        await decisionService.createDecision({
          agentType:   'CFO',
          agentName:   'CFO IA',
          category:    'FINANCE',
          title:       `📊 Rapport financier mensuel — MRR: ${estimatedMRR}€`,
          description: `FREE: ${freeUsers} | PREMIUM: ${premiumUsers} | ENTERPRISE: ${enterpriseUsers} | Taux conversion: ${conversionRate}% | MRR estimé: ${estimatedMRR}€`,
          reasoning:   'Rapport automatique mensuel du CFO IA.',
          priority:    'LOW',
          impact:      'MINIMAL',
          payload:     { freeUsers, premiumUsers, enterpriseUsers, estimatedMRR, conversionRate },
        });
      }

      logger.info(`💰 CFO — MRR: ${estimatedMRR}€ | Conversion: ${conversionRate}% | Expirations: ${expiringLicenses}`);
      return { estimatedMRR, conversionRate, expiringLicenses };

    } catch (err) {
      logger.error('CFO IA error:', err.message);
    }
  }

  // ══════════════════════════════════════════════════════════
  // CSO IA — Support client automatique
  // ══════════════════════════════════════════════════════════

  async runCSOSupportAnalysis() {
    logger.info('🎯 CSO IA — Analyse support client');
    try {
      const { ChatMessage, User } = require('../models');
      const { Op } = require('sequelize');
      const since24h = new Date(Date.now() - 24 * 3600 * 1000);

      const messageCount = await ChatMessage.count({ where: { createdAt: { [Op.gte]: since24h } } });
      const activeUsers  = await User.count({ where: { lastLoginAt: { [Op.gte]: since24h }, isActive: true } });

      logger.info(`🎯 CSO — Messages support 24h: ${messageCount} | Utilisateurs actifs: ${activeUsers}`);
      return { messageCount, activeUsers };

    } catch (err) {
      logger.error('CSO IA error:', err.message);
    }
  }

  // ══════════════════════════════════════════════════════════
  // CMO IA — Marketing & Croissance
  // ══════════════════════════════════════════════════════════

  async runCMOGrowthAnalysis() {
    logger.info('📣 CMO IA — Analyse croissance et marketing');
    try {
      const { User } = require('../models');
      const { Op }   = require('sequelize');
      const since7d  = new Date(Date.now() - 7 * 24 * 3600 * 1000);
      const since30d = new Date(Date.now() - 30 * 24 * 3600 * 1000);

      const [newUsersWeek, newUsersMonth, totalUsers] = await Promise.all([
        User.count({ where: { createdAt: { [Op.gte]: since7d } } }),
        User.count({ where: { createdAt: { [Op.gte]: since30d } } }),
        User.count({ where: { isActive: true } }),
      ]);

      const weeklyGrowthRate = totalUsers > 0 ? (newUsersWeek / totalUsers * 100).toFixed(1) : 0;

      // Si croissance faible, lancer une campagne
      if (newUsersWeek < 5 && totalUsers > 10) {
        await decisionService.createDecision({
          agentType:   'CMO',
          agentName:   'CMO IA',
          category:    'MARKETING',
          title:       `📣 Croissance faible — Campagne d'acquisition requise`,
          description: `Seulement ${newUsersWeek} nouveaux utilisateurs cette semaine (${weeklyGrowthRate}% croissance). Le CMO IA recommande une campagne marketing ciblée.`,
          reasoning:   'Taux de croissance hebdomadaire inférieur au seuil minimum (5 nouveaux users/semaine).',
          priority:    'MEDIUM',
          impact:      'MODERATE',
          payload:     { newUsersWeek, weeklyGrowthRate, action: 'LAUNCH_ACQUISITION_CAMPAIGN' },
        });
      }

      logger.info(`📣 CMO — Nouveaux users/semaine: ${newUsersWeek} | Croissance: ${weeklyGrowthRate}%`);
      return { newUsersWeek, newUsersMonth, totalUsers, weeklyGrowthRate };

    } catch (err) {
      logger.error('CMO IA error:', err.message);
    }
  }

  // ══════════════════════════════════════════════════════════
  // RAPPORT HEBDOMADAIRE SUPER ADMIN
  // ══════════════════════════════════════════════════════════

  async sendWeeklyAdminReport() {
    logger.info('📊 Rapport hebdomadaire super admin — Génération...');
    try {
      const { User, License, Decision } = require('../models');
      const { Op } = require('sequelize');
      const since7d = new Date(Date.now() - 7 * 24 * 3600 * 1000);

      const [totalUsers, newUsers, activeLicenses, pendingDecisions, completedDecisions] = await Promise.all([
        User.count({ where: { isActive: true } }),
        User.count({ where: { createdAt: { [Op.gte]: since7d } } }),
        License.count({ where: { status: 'ACTIVE' } }),
        Decision.count({ where: { status: 'PENDING' } }),
        Decision.count({ where: { status: 'COMPLETED', createdAt: { [Op.gte]: since7d } } }),
      ]);

      const premiumUsers    = await User.count({ where: { tier: 'PREMIUM',    isActive: true } });
      const enterpriseUsers = await User.count({ where: { tier: 'ENTERPRISE', isActive: true } });
      const estimatedMRR    = (premiumUsers * 29) + (enterpriseUsers * 99);

      const admins = await User.findAll({
        where: { role: 'SUPER_ADMIN', isActive: true },
        attributes: ['email', 'firstName'],
      });

      const weekLabel = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

      for (const admin of admins) {
        await emailService.send({
          to:      admin.email,
          subject: `📊 DLA Registry — Rapport hebdomadaire IA — Semaine du ${weekLabel}`,
          html: `
<div style="font-family:'Segoe UI',sans-serif;background:#0f172a;padding:0;margin:0">
<div style="max-width:650px;margin:0 auto;background:#1e293b;border-radius:16px;overflow:hidden">

  <div style="background:linear-gradient(135deg,#020818,#041230);padding:40px 32px;text-align:center">
    <div style="color:#d4a017;font-size:24px;font-weight:800;letter-spacing:0.05em">🏛 DLA Registry</div>
    <div style="color:#64748b;font-size:13px;margin-top:6px">Rapport hebdomadaire des Agents IA</div>
    <div style="color:#475569;font-size:12px;margin-top:4px">Semaine du ${weekLabel}</div>
  </div>

  <div style="padding:32px">
    <p style="color:#94a3b8;font-size:14px;margin:0 0 24px">Bonjour ${admin.firstName},<br>Voici le rapport hebdomadaire généré automatiquement par vos Agents IA.</p>

    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:28px">
      ${[
        { label: 'Utilisateurs actifs', value: totalUsers,         color: '#6366f1', icon: '👥' },
        { label: 'Nouveaux cette semaine', value: `+${newUsers}`,  color: '#10b981', icon: '🚀' },
        { label: 'Licences actives',    value: activeLicenses,     color: '#f59e0b', icon: '🔑' },
        { label: 'MRR estimé',          value: `${estimatedMRR}€`, color: '#34d399', icon: '💰' },
        { label: 'Décisions IA/semaine',value: completedDecisions,  color: '#8b5cf6', icon: '🤖' },
        { label: 'En attente approbation', value: pendingDecisions, color: pendingDecisions > 0 ? '#ef4444' : '#64748b', icon: '⏳' },
      ].map(s => `
        <div style="background:#0f172a;border-radius:10px;padding:16px;text-align:center;border:1px solid ${s.color}22">
          <div style="font-size:24px">${s.icon}</div>
          <div style="color:${s.color};font-size:22px;font-weight:800;margin:6px 0">${s.value}</div>
          <div style="color:#64748b;font-size:11px">${s.label}</div>
        </div>`).join('')}
    </div>

    <div style="background:#0f172a;border-radius:10px;padding:20px;margin-bottom:20px">
      <p style="color:#64748b;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;margin:0 0 12px">🤖 Agents IA actifs cette semaine</p>
      ${[
        { name: 'Directeur IA', icon: '👔', role: 'Coordination globale & rapports' },
        { name: 'CTO IA',       icon: '🔧', role: 'Sécurité, technique & surveillance' },
        { name: 'CFO IA',       icon: '💰', role: 'Finance, facturation & revenus' },
        { name: 'CSO IA',       icon: '🎯', role: 'Support client & satisfaction' },
        { name: 'CMO IA',       icon: '📣', role: 'Marketing, croissance & publicité' },
      ].map(a => `
        <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #1e293b">
          <span style="font-size:18px">${a.icon}</span>
          <div>
            <span style="color:white;font-size:13px;font-weight:600">${a.name}</span>
            <span style="color:#64748b;font-size:12px;margin-left:8px">${a.role}</span>
          </div>
          <span style="margin-left:auto;color:#10b981;font-size:11px">✅ Actif</span>
        </div>`).join('')}
    </div>

    ${pendingDecisions > 0 ? `
    <div style="background:#ef444418;border:1px solid #ef444444;border-radius:10px;padding:16px;margin-bottom:20px">
      <p style="color:#fca5a5;font-weight:600;margin:0 0 8px">⏳ ${pendingDecisions} décision(s) en attente de votre approbation</p>
      <a href="${process.env.APP_URL || 'http://localhost:5173'}/admin/decisions"
         style="display:inline-block;background:#ef4444;color:white;padding:8px 18px;border-radius:6px;text-decoration:none;font-weight:600;font-size:13px">
        Examiner les décisions →
      </a>
    </div>` : `
    <div style="background:#064e3b22;border:1px solid #065f4644;border-radius:10px;padding:16px;margin-bottom:20px">
      <p style="color:#34d399;margin:0">✅ Aucune décision en attente — La plateforme fonctionne de manière autonome.</p>
    </div>`}

    <a href="${process.env.APP_URL || 'http://localhost:5173'}/admin"
       style="display:block;background:#6366f1;color:white;padding:14px;border-radius:10px;text-decoration:none;font-weight:600;text-align:center">
      Accéder au tableau de bord super admin →
    </a>
  </div>

  <div style="padding:20px 32px;border-top:1px solid #334155;text-align:center">
    <p style="color:#475569;font-size:12px;margin:0">© ${new Date().getFullYear()} DJOLOGBAHA — DLA Registry — Géré par les Agents IA</p>
  </div>
</div></div>`,
        });
      }

      logger.info(`✅ Rapport hebdomadaire envoyé à ${admins.length} super admin(s)`);

    } catch (err) {
      logger.error('Weekly report error:', err.message);
    }
  }

  // ── Collecte des métriques globales ──────────────────────
  async _gatherPlatformMetrics() {
    try {
      const { User, License, Decision, ChatMessage } = require('../models');
      const { Op } = require('sequelize');
      const since24h = new Date(Date.now() - 24 * 3600 * 1000);

      const [totalUsers, activeLicenses, pendingDecisions, supportMessages] = await Promise.all([
        User.count({ where: { isActive: true } }),
        License.count({ where: { status: 'ACTIVE' } }),
        Decision.count({ where: { status: 'PENDING' } }),
        ChatMessage.count({ where: { createdAt: { [Op.gte]: since24h } } }),
      ]);

      return {
        date: new Date().toISOString(),
        totalUsers, activeLicenses, pendingDecisions, supportMessages,
        uptime: process.uptime(),
      };
    } catch {
      return { date: new Date().toISOString(), error: 'Métriques indisponibles' };
    }
  }
}

module.exports = new AutonomyEngine();
