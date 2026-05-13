// src/jobs/campaignScheduler.js
// DLA Registry v2.2.9 — Scheduler des campagnes automatisées
// Intègre dans le scheduler existant (src/jobs/scheduler.js)

const cron            = require('node-cron');
const campaignService = require('../services/CampaignService');
const emailService    = require('../services/EmailService');
const logger          = require('../utils/logger');

// ══════════════════════════════════════════════════════════
// JOBS AUTOMATIQUES
// ══════════════════════════════════════════════════════════

function startCampaignScheduler() {
  logger.info('📅 Campaign Scheduler démarré');

  // ── 1. Toutes les 5 min : Lancer les campagnes planifiées ──
  cron.schedule('*/5 * * * *', async () => {
    try {
      const { Campaign } = require('../models');
      const { Op } = require('sequelize');

      const pending = await Campaign.findAll({
        where: {
          status:      'SCHEDULED',
          scheduledAt: { [Op.lte]: new Date() },
          type:        'EMAIL',
        },
        limit: 10,
      });

      for (const campaign of pending) {
        logger.info(`⏰ Lancement campagne planifiée: ${campaign.name}`);
        await campaignService.launchEmailCampaign(campaign.id);
      }

    } catch (err) {
      logger.error('Campaign scheduler error:', err.message);
    }
  });

  // ── 2. Tous les jours à 9h00 : Alertes expiration licences ──
  cron.schedule('0 9 * * *', async () => {
    try {
      logger.info('🔔 Check licences expirant bientôt...');
      const { License, User } = require('../models');
      const { Op } = require('sequelize');

      // Licences expirant dans 7 jours
      const in7days = new Date(Date.now() + 7 * 24 * 3600 * 1000);
      const licenses = await License.findAll({
        where: {
          status:    'ACTIVE',
          expiresAt: {
            [Op.between]: [new Date(), in7days],
          },
        },
        include: [{ model: User, as: 'user', attributes: ['id', 'firstName', 'email'] }],
        limit: 500,
      });

      for (const license of licenses) {
        if (!license.user) continue;
        const daysLeft = Math.ceil((new Date(license.expiresAt) - Date.now()) / (1000 * 3600 * 24));
        await campaignService.onLicenseExpiringSoon(license.user, license, daysLeft);
        logger.info(`⚠️ Email expiration envoyé → ${license.user.email} (${daysLeft}j)`);
      }

      logger.info(`✅ ${licenses.length} alertes expiration traitées`);

    } catch (err) {
      logger.error('License expiry check error:', err.message);
    }
  });

  // ── 3. Tous les lundis à 10h : Newsletter hebdomadaire ────
  cron.schedule('0 10 * * 1', async () => {
    try {
      logger.info('📬 Envoi newsletter hebdomadaire...');

      const { User } = require('../models');
      const users = await User.findAll({
        where: { isActive: true, newsletterOptIn: true },
        attributes: ['id', 'firstName', 'email', 'tier'],
        limit: 5000,
      });

      if (users.length === 0) {
        logger.info('📬 Aucun abonné newsletter actif');
        return;
      }

      // Génère le contenu avec l'Agent Marketing
      const response = await require('../agents/AgentOrchestrator').sendMessage(
        'MARKETING',
        `Génère une newsletter hebdomadaire pour DLA Registry. 
        Inclus : 1 nouveauté produit, 1 astuce technique, 1 article de blog recommandé.
        Retourne en JSON : { title, intro, newsItem, technicalTip, blogPost }`,
        null, {}
      );

      let newsletterContent = { title: 'Nouveautés DLA Registry', intro: '', technicalTip: '' };
      try {
        const clean = response.content.replace(/```json|```/g, '').trim();
        newsletterContent = JSON.parse(clean);
      } catch (_) {
        newsletterContent.intro = response.content;
      }

      const month = new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
      const tpl   = emailService.templateNewsletter({ month });

      const featuresHtml = [
        newsletterContent.newsItem,
        newsletterContent.technicalTip,
        newsletterContent.blogPost,
      ].filter(Boolean).map(f => `<div class="feature"><p>• ${f}</p></div>`).join('');

      const results = await emailService.sendBatch(
        users.map(u => ({ email: u.email, firstName: u.firstName, tier: u.tier })),
        {
          subject: tpl.subject.replace('{{month}}', month),
          html:    tpl.html
            .replace('{{features}}', featuresHtml)
            .replace('{{tip}}', newsletterContent.technicalTip || 'Utilisez les webhooks pour synchroniser vos licences en temps réel.'),
        }
      );

      const sent = results.filter(r => r.success).length;
      logger.info(`✅ Newsletter envoyée — ${sent}/${users.length}`);

    } catch (err) {
      logger.error('Newsletter error:', err.message);
    }
  });

  // ── 4. Tous les jours à 10h : Réactivation inactifs (30j) ─
  cron.schedule('0 10 * * *', async () => {
    try {
      const { User } = require('../models');
      const { Op }   = require('sequelize');

      // Utilisateurs inactifs depuis exactement 30 jours
      const target = new Date(Date.now() - 30 * 24 * 3600 * 1000);
      const users  = await User.findAll({
        where: {
          isActive:    true,
          lastLoginAt: {
            [Op.between]: [
              new Date(target.getTime() - 3600 * 1000),
              new Date(target.getTime() + 3600 * 1000),
            ],
          },
        },
        limit: 200,
      });

      for (const user of users) {
        await emailService.send({
          to:      user.email,
          subject: `📊 ${user.firstName}, vos licences vous attendent !`,
          html: `
<div style="font-family:sans-serif;background:#1e293b;padding:32px;border-radius:12px;color:#e2e8f0;max-width:500px">
  <h2 style="color:white">Bonjour ${user.firstName} 👋</h2>
  <p style="color:#94a3b8">Vous n'avez pas visité DLA Registry depuis 30 jours. Vos licences et votre tableau de bord vous attendent !</p>
  <a href="https://app.dla-registry.com" style="display:inline-block;background:#6366f1;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;margin-top:16px">
    Revenir sur DLA Registry →
  </a>
</div>`,
        });
      }

      if (users.length > 0) logger.info(`✅ ${users.length} emails de réactivation envoyés`);

    } catch (err) {
      logger.error('Reactivation email error:', err.message);
    }
  });

  // ── 5. 1er du mois à 8h : Rapport mensuel admin ──────────
  cron.schedule('0 8 1 * *', async () => {
    try {
      const adminEmail = process.env.ADMIN_EMAIL || 'djologbaha@gmail.com';
      const { User, License, Campaign } = require('../models');

      const [totalUsers, totalLicenses, totalCampaigns] = await Promise.all([
        User.count({ where: { isActive: true } }),
        License.count({ where: { status: 'ACTIVE' } }),
        Campaign.count({ where: { status: 'COMPLETED' } }),
      ]);

      await emailService.send({
        to:      adminEmail,
        subject: `📊 Rapport mensuel DLA Registry — ${new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`,
        html: `
<div style="font-family:sans-serif;background:#1e293b;padding:32px;border-radius:12px;color:#e2e8f0;max-width:500px">
  <h2 style="color:#d4a017">🏛 DLA Registry — Rapport Mensuel</h2>
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px;margin:24px 0">
    <div style="background:#0f172a;padding:16px;border-radius:8px;text-align:center">
      <div style="color:#6366f1;font-size:28px;font-weight:800">${totalUsers}</div>
      <div style="color:#64748b;font-size:12px">Utilisateurs actifs</div>
    </div>
    <div style="background:#0f172a;padding:16px;border-radius:8px;text-align:center">
      <div style="color:#f59e0b;font-size:28px;font-weight:800">${totalLicenses}</div>
      <div style="color:#64748b;font-size:12px">Licences actives</div>
    </div>
    <div style="background:#0f172a;padding:16px;border-radius:8px;text-align:center">
      <div style="color:#10b981;font-size:28px;font-weight:800">${totalCampaigns}</div>
      <div style="color:#64748b;font-size:12px">Campagnes envoyées</div>
    </div>
  </div>
  <a href="https://app.dla-registry.com/admin" style="display:inline-block;background:#6366f1;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600">
    Voir le tableau de bord admin →
  </a>
</div>`,
      });

      logger.info('✅ Rapport mensuel admin envoyé');

    } catch (err) {
      logger.error('Monthly report error:', err.message);
    }
  });
}

module.exports = { startCampaignScheduler };
