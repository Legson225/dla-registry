const Anthropic = require('@anthropic-ai/sdk');
const { config } = require('./index');
const logger = require('../utils/logger');

let anthropicClient = null;

const getAnthropicClient = () => {
  if (!anthropicClient) {
    if (!config.anthropic.apiKey) {
      logger.warn('Anthropic API key not configured - AI agents disabled');
      return null;
    }
    anthropicClient = new Anthropic({ apiKey: config.anthropic.apiKey });
  }
  return anthropicClient;
};

module.exports = { getAnthropicClient };
