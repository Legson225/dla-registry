const { AgentOrchestrator } = require('./AgentOrchestrator');

class SupportAgent extends AgentOrchestrator {
  constructor(userId) {
    super(userId);
    this.agentType = 'SUPPORT';
  }

  async respond(message, history = []) {
    return this.processMessage(message, this.agentType, history);
  }
}

module.exports = SupportAgent;
