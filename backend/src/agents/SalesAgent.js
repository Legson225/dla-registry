const { AgentOrchestrator } = require('./AgentOrchestrator');

class SalesAgent extends AgentOrchestrator {
  constructor(userId) {
    super(userId);
    this.agentType = 'SALES';
  }

  async respond(message, history = []) {
    return this.processMessage(message, this.agentType, history);
  }
}

module.exports = SalesAgent;
