const { AgentOrchestrator } = require('./AgentOrchestrator');
const { License, Validation } = require('../models');
const { Op } = require('sequelize');
const logger = require('../utils/logger');

class ComplianceAgent extends AgentOrchestrator {
  constructor(userId) {
    super(userId);
    this.agentType = 'COMPLIANCE';
  }

  async respond(message, history = []) {
    return this.processMessage(message, this.agentType, history);
  }

  // Detect suspicious validation patterns
  static async detectAnomalies() {
    const oneHourAgo = new Date(Date.now() - 3600000);
    const { sequelize } = require('../models');

    // Find licenses with excessive validation attempts
    const suspicious = await Validation.findAll({
      where: { createdAt: { [Op.gte]: oneHourAgo }, isValid: false },
      attributes: [
        'licenseId',
        [sequelize.fn('COUNT', sequelize.col('id')), 'failCount'],
      ],
      group: ['licenseId'],
      having: sequelize.where(sequelize.fn('COUNT', sequelize.col('id')), { [Op.gte]: 10 }),
      raw: true,
    });

    if (suspicious.length > 0) {
      logger.warn(`Compliance: ${suspicious.length} licenses with high failure rate detected`);
    }

    return suspicious;
  }
}

module.exports = ComplianceAgent;
