// src/controllers/AutonomyController.js
// DLA Registry — API Autonomie (Super Admin uniquement)

const autonomyEngine  = require('../services/AutonomyEngine');
const decisionService = require('../services/DecisionService');
const logger          = require('../utils/logger');

class AutonomyController {

  // GET /api/v1/autonomy/status
  static async getStatus(req, res, next) {
    try {
      const metrics = await autonomyEngine._gatherPlatformMetrics();
      const stats   = await decisionService.getStats();
      res.json({
        success: true,
        data: {
          status:   'AUTONOMOUS',
          mode:     'AI_MANAGED',
          agents:   ['DIRECTOR','CTO','CFO','CSO','CMO','SECURITY','LEGAL','DEVOPS'],
          metrics,
          decisionStats: stats,
          uptime:   Math.floor(process.uptime()),
          version:  'v2.2.9',
        },
      });
    } catch (err) { next(err); }
  }

  // GET /api/v1/autonomy/decisions
  static async getDecisions(req, res, next) {
    try {
      const { Decision } = require('../models');
      const { Op } = require('sequelize');
      const { status, priority, agentType, limit = 50, offset = 0 } = req.query;

      const where = {};
      if (status)    where.status    = status;
      if (priority)  where.priority  = priority;
      if (agentType) where.agentType = agentType;

      const { rows: decisions, count } = await Decision.findAndCountAll({
        where,
        order: [['createdAt', 'DESC']],
        limit:  parseInt(limit),
        offset: parseInt(offset),
      });

      res.json({ success: true, data: { decisions, total: count } });
    } catch (err) { next(err); }
  }

  // GET /api/v1/autonomy/decisions/pending
  static async getPendingDecisions(req, res, next) {
    try {
      const { Decision } = require('../models');
      const decisions = await Decision.findAll({
        where: { status: 'PENDING' },
        order: [
          [Decision.sequelize.literal(`CASE priority WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'MEDIUM' THEN 3 ELSE 4 END`), 'ASC'],
          ['createdAt', 'DESC'],
        ],
      });
      res.json({ success: true, data: { decisions, total: decisions.length } });
    } catch (err) { next(err); }
  }

  // POST /api/v1/autonomy/decisions/:id/approve
  static async approveDecision(req, res, next) {
    try {
      const { comment = '' } = req.body;
      const decision = await decisionService.approve(req.params.id, req.userId, comment);
      res.json({ success: true, data: { decision }, message: 'Décision approuvée et en cours d\'exécution' });
    } catch (err) { next(err); }
  }

  // POST /api/v1/autonomy/decisions/:id/reject
  static async rejectDecision(req, res, next) {
    try {
      const { comment = '' } = req.body;
      const decision = await decisionService.reject(req.params.id, req.userId, comment);
      res.json({ success: true, data: { decision }, message: 'Décision rejetée' });
    } catch (err) { next(err); }
  }

  // POST /api/v1/autonomy/trigger/:agent
  // Déclenche manuellement un agent
  static async triggerAgent(req, res, next) {
    try {
      const { agent } = req.params;
      let result;
      switch (agent.toUpperCase()) {
        case 'DIRECTOR': result = await autonomyEngine.runDailyDirectorReport(); break;
        case 'CTO':      result = await autonomyEngine.runCTOSecurityScan();     break;
        case 'CFO':      result = await autonomyEngine.runCFOFinancialReview();  break;
        case 'CSO':      result = await autonomyEngine.runCSOSupportAnalysis();  break;
        case 'CMO':      result = await autonomyEngine.runCMOGrowthAnalysis();   break;
        case 'REPORT':   result = await autonomyEngine.sendWeeklyAdminReport();  break;
        default: return res.status(400).json({ success: false, error: { message: `Agent inconnu: ${agent}` } });
      }
      res.json({ success: true, data: { agent: agent.toUpperCase(), result }, message: `Agent ${agent} déclenché` });
    } catch (err) { next(err); }
  }

  // GET /api/v1/autonomy/stats
  static async getStats(req, res, next) {
    try {
      const stats = await decisionService.getStats();
      res.json({ success: true, data: stats });
    } catch (err) { next(err); }
  }
}

module.exports = AutonomyController;
