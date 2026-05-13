// src/controllers/CampaignController.js
// DLA Registry v2.2.9 — API Campagnes

const campaignService = require('../services/CampaignService');
const logger          = require('../utils/logger');

class CampaignController {

  // POST /api/v1/campaigns/marketing
  static async createMarketing(req, res, next) {
    try {
      const { name, goal, targetAudience, tone, channels } = req.body;
      if (!name || !goal) return res.status(400).json({ success: false, error: { message: 'name et goal requis' } });

      const { User } = require('../models');
      const user = await User.findByPk(req.userId);

      const result = await campaignService.createMarketingCampaign({ name, goal, targetAudience, tone, channels, user });
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  // POST /api/v1/campaigns/advertising
  static async createAdvertising(req, res, next) {
    try {
      const { name, platform, budget, targetAudience, product } = req.body;
      if (!name || !platform) return res.status(400).json({ success: false, error: { message: 'name et platform requis' } });

      const { User } = require('../models');
      const user = await User.findByPk(req.userId);

      const result = await campaignService.createAdvertisingCampaign({ name, platform, budget, targetAudience, product, user });
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  // POST /api/v1/campaigns/email
  static async createEmail(req, res, next) {
    try {
      const { name, type, targetAudience, scheduledAt } = req.body;
      if (!name) return res.status(400).json({ success: false, error: { message: 'name requis' } });

      const { User } = require('../models');
      const user = await User.findByPk(req.userId);

      const result = await campaignService.createEmailCampaign({ name, type, targetAudience, scheduledAt, user });
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  // POST /api/v1/campaigns/:id/launch
  static async launch(req, res, next) {
    try {
      const result = await campaignService.launchEmailCampaign(req.params.id);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  // GET /api/v1/campaigns
  static async list(req, res, next) {
    try {
      const { Campaign } = require('../models');
      const campaigns = await Campaign.findAll({
        where: { userId: req.userId },
        order: [['createdAt', 'DESC']],
        limit: 50,
      });
      res.json({ success: true, data: { campaigns, total: campaigns.length } });
    } catch (err) { next(err); }
  }

  // GET /api/v1/campaigns/:id
  static async getOne(req, res, next) {
    try {
      const { Campaign } = require('../models');
      const campaign = await Campaign.findOne({ where: { id: req.params.id, userId: req.userId } });
      if (!campaign) return res.status(404).json({ success: false, error: { message: 'Campagne introuvable' } });
      res.json({ success: true, data: { campaign } });
    } catch (err) { next(err); }
  }

  // DELETE /api/v1/campaigns/:id
  static async remove(req, res, next) {
    try {
      const { Campaign } = require('../models');
      const campaign = await Campaign.findOne({ where: { id: req.params.id, userId: req.userId } });
      if (!campaign) return res.status(404).json({ success: false, error: { message: 'Campagne introuvable' } });
      await campaign.destroy();
      res.json({ success: true, message: 'Campagne supprimée' });
    } catch (err) { next(err); }
  }
}

module.exports = CampaignController;
