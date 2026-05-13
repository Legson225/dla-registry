// src/services/CampaignService.js
// DLA Registry v2.2.9 — Moteur de campagnes automatisées
// Intègre : AgentOrchestrator (IA) + EmailService + Scheduler

const emailService     = require('./EmailService');
const agentOrchestrator = require('../agents/AgentOrchestrator');
const logger            = require('../utils/logger');

class CampaignService {

  // ══════════════════════════════════════════════════════════
  // CRÉER UNE CAMPAGNE AVEC L'AGENT IA
  // ══════════════════════════════════════════════════════════

  // ── L'agent Marketing génère le contenu ──────────────────
  async createMarketingCampaign({ name, goal, targetAudience, tone, channels, user }) {
    logger.info(`📣 Agent Marketing — Génération campagne: ${name}`);

    const prompt = `Crée une campagne marketing complète pour DLA Registry avec ces paramètres :
- Nom : ${name}
- Objectif : ${goal}
- Audience : ${targetAudience}
- Ton : ${tone || 'professionnel'}
- Canaux : ${channels?.join(', ') || 'email, LinkedIn, Twitter'}

Génère :
1. Un titre accrocheur
2. Un sous-titre
3. Un message principal (150 mots max)
4. 3 points clés (bullet points)
5. Un CTA (call-to-action)
6. Hashtags pour LinkedIn/Twitter

Format de réponse : JSON uniquement avec les clés : title, subtitle, body, keyPoints (array), cta, hashtags (array)`;

    const response = await agentOrchestrator.sendMessage('MARKETING', prompt, user, {});

    let content = {};
    try {
      const clean = response.content.replace(/```json|```/g, '').trim();
      content = JSON.parse(clean);
    } catch {
      content = { title: name, body: response.content };
    }

    // Sauvegarde en base
    const { Campaign } = require('../models');
    const campaign = await Campaign.create({
      name,
      type:            'MARKETING',
      status:          'DRAFT',
      targetAudience:  targetAudience || 'ALL',
      content:         JSON.stringify(content),
      agentGenerated:  true,
      agentType:       'MARKETING',
      agentPrompt:     prompt,
      userId:          user?.id || null,
    });

    return { campaign, content };
  }

  // ── L'agent Publicité génère les annonces ────────────────
  async createAdvertisingCampaign({ name, platform, budget, targetAudience, product, user }) {
    logger.info(`📢 Agent Publicité — Génération campagne: ${name} sur ${platform}`);

    const prompt = `Crée une campagne publicitaire pour DLA Registry avec ces paramètres :
- Plateforme : ${platform} (Google Ads / LinkedIn / Twitter / Facebook)
- Budget : ${budget || '500€/mois'}
- Audience cible : ${targetAudience}
- Produit mis en avant : ${product || 'DLA Registry — Gestion de licences logicielles'}

Génère :
1. Titre principal (max 30 caractères pour Google, 150 pour LinkedIn)
2. Description (max 90 caractères pour Google, 600 pour LinkedIn)
3. 5 mots-clés SEA prioritaires
4. 3 variantes d'annonces (A/B test)
5. Estimation CPM/CPC pour ${platform}
6. Audiences suggérées pour le ciblage

Format : JSON avec clés : headline, description, keywords (array), variants (array), estimatedCost, targetingOptions`;

    const response = await agentOrchestrator.sendMessage('ADVERTISING', prompt, user, {});

    let content = {};
    try {
      const clean = response.content.replace(/```json|```/g, '').trim();
      content = JSON.parse(clean);
    } catch {
      content = { headline: name, description: response.content };
    }

    const { Campaign } = require('../models');
    const campaign = await Campaign.create({
      name,
      type:            'ADVERTISING',
      status:          'DRAFT',
      targetAudience:  'ALL',
      subject:         content.headline,
      content:         JSON.stringify(content),
      agentGenerated:  true,
      agentType:       'ADVERTISING',
      agentPrompt:     prompt,
      userId:          user?.id || null,
      targetFilter:    { platform, budget },
    });

    return { campaign, content };
  }

  // ── L'agent Email génère et envoie automatiquement ───────
  async createEmailCampaign({ name, type, targetAudience, scheduledAt, user }) {
    logger.info(`📧 Agent Email — Génération campagne email: ${name}`);

    const prompt = `Crée une campagne email pour DLA Registry avec ces paramètres :
- Type : ${type} (WELCOME / NEWSLETTER / RETENTION / ANNOUNCEMENT / ONBOARDING)
- Audience : ${targetAudience}
- Ton : professionnel et orienté développeur

Génère :
1. Sujet de l'email (accrocheur, max 60 caractères)
2. Corps de l'email en HTML (design sombre, couleurs DLA Registry : navy/gold/indigo)
3. Texte alternatif (plain text)
4. Score d'engagement estimé (1-10)

Format : JSON avec clés : subject, htmlBody, textBody, engagementScore`;

    const response = await agentOrchestrator.sendMessage('EMAIL', prompt, user, {});

    let content = {};
    try {
      const clean = response.content.replace(/```json|```/g, '').trim();
      content = JSON.parse(clean);
    } catch {
      content = { subject: name, htmlBody: response.content, textBody: response.content };
    }

    const { Campaign } = require('../models');
    const campaign = await Campaign.create({
      name,
      type:            'EMAIL',
      status:          scheduledAt ? 'SCHEDULED' : 'DRAFT',
      targetAudience:  targetAudience || 'ALL',
      subject:         content.subject,
      htmlContent:     content.htmlBody,
      content:         content.textBody,
      agentGenerated:  true,
      agentType:       'EMAIL',
      agentPrompt:     prompt,
      scheduledAt:     scheduledAt || null,
      userId:          user?.id || null,
    });

    return { campaign, content };
  }

  // ══════════════════════════════════════════════════════════
  // LANCER UNE CAMPAGNE EMAIL
  // ══════════════════════════════════════════════════════════

  async launchEmailCampaign(campaignId) {
    const { Campaign, User } = require('../models');
    const campaign = await Campaign.findByPk(campaignId);

    if (!campaign) throw new Error(`Campagne ${campaignId} introuvable`);
    if (!['DRAFT', 'SCHEDULED'].includes(campaign.status)) {
      throw new Error(`Campagne déjà ${campaign.status}`);
    }

    logger.info(`🚀 Lancement campagne email: ${campaign.name}`);

    // Met à jour le statut
    await campaign.update({ status: 'RUNNING', startedAt: new Date() });

    // Récupère les destinataires selon le ciblage
    const recipients = await this._getRecipients(campaign.targetAudience, campaign.targetFilter);
    logger.info(`📋 ${recipients.length} destinataires trouvés`);

    if (recipients.length === 0) {
      await campaign.update({ status: 'COMPLETED', completedAt: new Date() });
      return { sent: 0, failed: 0 };
    }

    // Envoi en batch
    const results = await emailService.sendBatch(recipients, {
      subject: campaign.subject,
      html:    campaign.htmlContent,
      text:    campaign.content,
    });

    const sent   = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    // Mise à jour des stats
    await campaign.update({
      status:      'COMPLETED',
      completedAt: new Date(),
      stats: {
        ...campaign.stats,
        totalRecipients: recipients.length,
        sent,
        failed,
      },
    });

    logger.info(`✅ Campagne "${campaign.name}" terminée — ${sent} envoyés, ${failed} échecs`);
    return { campaignId, sent, failed, total: recipients.length };
  }

  // ══════════════════════════════════════════════════════════
  // SÉQUENCES D'ONBOARDING AUTOMATIQUES
  // ══════════════════════════════════════════════════════════

  async triggerOnboardingSequence(userId) {
    const { User } = require('../models');
    const user = await User.findByPk(userId);
    if (!user) return;

    const sequence = [
      { step: 1, delayHours: 0,  template: 'welcome',      subject: '🎉 Bienvenue sur DLA Registry !' },
      { step: 2, delayHours: 24, template: 'tip_first_license', subject: '🔑 Créez votre première licence en 2 min' },
      { step: 3, delayHours: 72, template: 'tip_api_integration', subject: '⚡ Intégrez DLA Registry dans votre app' },
      { step: 4, delayHours: 168, template: 'week_check', subject: '📊 Comment se passe votre première semaine ?' },
    ];

    for (const step of sequence) {
      const sendAt = new Date(Date.now() + step.delayHours * 3600 * 1000);

      const { Campaign } = require('../models');
      await Campaign.create({
        name:            `Onboarding — Étape ${step.step} — ${user.email}`,
        type:            'ONBOARDING',
        status:          'SCHEDULED',
        targetAudience:  'CUSTOM',
        targetFilter:    { userId },
        subject:         step.subject,
        templateId:      step.template,
        isSequence:      true,
        sequenceStep:    step.step,
        scheduledAt:     sendAt,
        userId:          userId,
      });
    }

    logger.info(`✅ Séquence onboarding créée pour ${user.email} (4 emails)`);
  }

  // ══════════════════════════════════════════════════════════
  // EMAILS AUTOMATIQUES (déclenchés par événements)
  // ══════════════════════════════════════════════════════════

  // Appelé après inscription
  async onUserRegistered(user) {
    const tpl = emailService.templateWelcome({
      firstName: user.firstName,
      tier:      user.tier,
    });
    await emailService.send({
      to:      user.email,
      subject: tpl.subject.replace('{{firstName}}', user.firstName),
      html:    emailService._personalize(tpl.html, { firstName: user.firstName, tier: user.tier }),
    });
    await this.triggerOnboardingSequence(user.id);
  }

  // Appelé quand une licence expire dans X jours
  async onLicenseExpiringSoon(user, license, daysLeft) {
    const tpl = emailService.templateLicenseExpiring({});
    await emailService.send({
      to:      user.email,
      subject: tpl.subject
        .replace('{{productName}}', license.productName)
        .replace('{{daysLeft}}', daysLeft),
      html: emailService._personalize(tpl.html, {
        firstName:   user.firstName,
        productName: license.productName,
        licenseKey:  license.licenseKey,
        daysLeft:    String(daysLeft),
        renewUrl:    `https://app.dla-registry.com/licenses`,
      }),
    });
  }

  // Appelé après un paiement Stripe réussi
  async onPaymentSuccess(user, payment) {
    const tpl = emailService.templatePaymentConfirmed({});
    await emailService.send({
      to:      user.email,
      subject: tpl.subject.replace('{{plan}}', payment.plan),
      html: emailService._personalize(tpl.html, {
        firstName:  user.firstName,
        plan:       payment.plan,
        amount:     payment.amount,
        invoiceUrl: payment.invoiceUrl || 'https://app.dla-registry.com/settings',
      }),
    });
  }

  // ══════════════════════════════════════════════════════════
  // HELPERS
  // ══════════════════════════════════════════════════════════

  async _getRecipients(audience, filter = {}) {
    const { User } = require('../models');
    const { Op }   = require('sequelize');
    const where    = { isActive: true };

    if (audience === 'FREE')       where.tier = 'FREE';
    if (audience === 'PREMIUM')    where.tier = 'PREMIUM';
    if (audience === 'ENTERPRISE') where.tier = 'ENTERPRISE';
    if (audience === 'NEW') {
      where.createdAt = { [Op.gte]: new Date(Date.now() - 7 * 24 * 3600 * 1000) };
    }
    if (audience === 'INACTIVE') {
      where.lastLoginAt = { [Op.lte]: new Date(Date.now() - 30 * 24 * 3600 * 1000) };
    }
    if (audience === 'CUSTOM' && filter.userId) {
      where.id = filter.userId;
    }

    const users = await User.findAll({
      where,
      attributes: ['id', 'firstName', 'lastName', 'email', 'tier'],
      limit: 10000,
    });

    return users.map(u => ({
      id:        u.id,
      email:     u.email,
      firstName: u.firstName,
      lastName:  u.lastName,
      tier:      u.tier,
    }));
  }
}

module.exports = new CampaignService();
