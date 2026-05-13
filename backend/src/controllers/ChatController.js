// src/controllers/ChatController.js
// DLA Registry v2.2.9 — ChatController corrigé
const { ChatMessage } = require('../models');
const agentOrchestrator = require('../agents/AgentOrchestrator');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

class ChatController {

  static async sendMessage(req, res, next) {
    const sessionId = req.body.sessionId || uuidv4();
    const agentType = req.body.agentType || 'SUPPORT';

    try {
      const { message } = req.body;

      if (!message?.trim()) {
        return res.status(400).json({ success: false, error: { message: 'Message requis' } });
      }

      const userId = req.userId;

      // ── 1. Sauvegarde message utilisateur (défensive) ─────────
      try {
        await ChatMessage.create({
          userId,
          sessionId,
          role: 'user',
          content: message,
          ...(ChatMessage.rawAttributes?.agentType ? { agentType } : {}),
        });
      } catch (e) {
        logger.warn('ChatMessage.create user warning:', e.message);
      }

      // ── 2. Historique ─────────────────────────────────────────
      let history = [];
      try {
        const rows = await ChatMessage.findAll({
          where: { userId, sessionId },
          order: [['createdAt', 'ASC']],
          limit: 20,
        });
        history = rows.slice(0, -1).map(m => ({ role: m.role, content: m.content }));
      } catch (e) {
        logger.warn('History fetch warning:', e.message);
      }

      // ── 3. Profil utilisateur ─────────────────────────────────
      let user = null;
      try {
        const { User } = require('../models');
        user = await User.findByPk(userId, {
          attributes: ['firstName', 'lastName', 'email', 'tier'],
        });
      } catch (e) {
        logger.warn('User fetch warning:', e.message);
      }

      // ── 4. Stats licences ─────────────────────────────────────
      let licenseStats = { totalLicenses: 0, activeLicenses: 0 };
      try {
        const { License } = require('../models');
        licenseStats.totalLicenses  = await License.count({ where: { userId } });
        licenseStats.activeLicenses = await License.count({ where: { userId, status: 'ACTIVE' } });
      } catch (e) {
        // Silencieux — non critique
      }

      // ── 5. Appel agent IA ────────────────────────────────────
      logger.info(`📤 Calling agent ${agentType} for user ${userId}`);

      const response = await agentOrchestrator.sendMessage(
        agentType,
        message,
        user,
        { history, ...licenseStats }
      );

      logger.info(`✅ Agent ${agentType} OK — tokens: ${response.tokens?.total || 0}`);

      // ── 6. Sauvegarde réponse (défensive) ────────────────────
      let savedMessage = null;
      try {
        const createData = {
          userId,
          sessionId,
          role: 'assistant',
          content: response.content,
        };
        // Ajoute les champs optionnels seulement s'ils existent dans le modèle
        if (ChatMessage.rawAttributes?.agentType)  createData.agentType  = agentType;
        if (ChatMessage.rawAttributes?.tokenCount) createData.tokenCount = response.tokens?.total || 0;

        savedMessage = await ChatMessage.create(createData);
      } catch (e) {
        logger.warn('ChatMessage.create assistant warning:', e.message);
      }

      // ── 7. Réponse ───────────────────────────────────────────
      return res.json({
        success: true,
        data: {
          sessionId,
          message: {
            id:        savedMessage?.id || uuidv4(),
            role:      'assistant',
            content:   response.content,
            agentType,
            createdAt: new Date(),
          },
          agentType,
          model:  response.model,
          tokens: response.tokens,
        },
      });

    } catch (err) {
      // Log complet de l'erreur pour diagnostiquer
      logger.error('Chat error:', err?.message || String(err));
      if (err?.stack) logger.error('Stack:', err.stack.split('\n')[1]);

      // Réponse gracieuse — ne jamais planter l'UI
      return res.json({
        success: true,
        data: {
          sessionId,
          message: {
            role:      'assistant',
            content:   `⚠️ Agent temporairement indisponible. Réessayez dans quelques instants ou contactez support@dla-registry.com`,
            agentType,
            createdAt: new Date(),
          },
        },
      });
    }
  }

  static async getAgents(req, res) {
    try {
      const agents = agentOrchestrator.getAgentsList();
      return res.json({
        success: true,
        data: { agents, total: agents.length, model: 'llama-3.1-8b-instant', provider: 'Groq AI' },
      });
    } catch (err) {
      return res.json({ success: true, data: { agents: [], total: 0 } });
    }
  }

  static async getHistory(req, res, next) {
    try {
      const { sessionId } = req.params;
      const messages = await ChatMessage.findAll({
        where: { userId: req.userId, sessionId },
        order: [['createdAt', 'ASC']],
      });
      return res.json({ success: true, data: { messages, sessionId } });
    } catch (err) { next(err); }
  }

  static async getSessions(req, res, next) {
    try {
      const { sequelize } = require('../models');
      const sessions = await ChatMessage.findAll({
        where: { userId: req.userId },
        attributes: [
          'sessionId',
          ...(ChatMessage.rawAttributes?.agentType ? ['agentType'] : []),
          [sequelize.fn('COUNT', sequelize.col('id')), 'messageCount'],
          [sequelize.fn('MAX', sequelize.col('createdAt')), 'lastActivity'],
        ],
        group: ChatMessage.rawAttributes?.agentType ? ['sessionId', 'agentType'] : ['sessionId'],
        order: [[sequelize.fn('MAX', sequelize.col('createdAt')), 'DESC']],
        limit: 20,
        raw: true,
      });
      return res.json({ success: true, data: { sessions } });
    } catch (err) { next(err); }
  }

  static async deleteSession(req, res, next) {
    try {
      const { sessionId } = req.params;
      await ChatMessage.destroy({ where: { userId: req.userId, sessionId } });
      return res.json({ success: true, message: 'Session supprimée' });
    } catch (err) { next(err); }
  }
}

module.exports = ChatController;
