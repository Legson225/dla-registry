const { AgentOrchestrator } = require('./AgentOrchestrator');

class ChatAgent extends AgentOrchestrator {
  constructor(userId) {
    super(userId);
    this.agentType = 'GENERAL';
  }

  async streamMessage(userMessage, history, onChunk) {
    const client = this.client;
    if (!client) {
      if (onChunk) onChunk('IA non disponible.');
      return 'IA non disponible.';
    }

    const context = await this.buildContext(this.agentType);
    const messages = this.buildMessages(history.slice(-10), userMessage);
    const { config } = require('../config');
    const { SYSTEM_PROMPTS } = require('./AgentOrchestrator');

    let fullContent = '';

    try {
      const stream = await client.messages.stream({
        model: config.anthropic.model,
        max_tokens: 1024,
        system: (SYSTEM_PROMPTS?.GENERAL || 'You are a helpful assistant.') + context,
        messages,
      });

      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' && chunk.delta?.text) {
          fullContent += chunk.delta.text;
          if (onChunk) onChunk(chunk.delta.text);
        }
      }
    } catch (err) {
      fullContent = 'Erreur lors de la génération de la réponse.';
      if (onChunk) onChunk(fullContent);
    }

    return fullContent;
  }
}

module.exports = ChatAgent;
