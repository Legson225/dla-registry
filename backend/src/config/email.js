const sgMail = require('@sendgrid/mail');
const { config } = require('./index');
const logger = require('../utils/logger');

let initialized = false;

const initEmail = () => {
  if (!config.email.apiKey) {
    logger.warn('SendGrid API key not configured - emails disabled');
    return false;
  }
  sgMail.setApiKey(config.email.apiKey);
  initialized = true;
  logger.info('✅ Email service initialized');
  return true;
};

const getMailClient = () => {
  if (!initialized) initEmail();
  return initialized ? sgMail : null;
};

module.exports = { initEmail, getMailClient };
