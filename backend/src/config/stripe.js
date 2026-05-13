const Stripe = require('stripe');
const { config } = require('./index');
const logger = require('../utils/logger');

let stripeClient = null;

const getStripeClient = () => {
  if (!stripeClient) {
    if (!config.stripe.secretKey) {
      logger.warn('Stripe secret key not configured - payments disabled');
      return null;
    }
    stripeClient = new Stripe(config.stripe.secretKey, {
      apiVersion: '2023-10-16',
    });
  }
  return stripeClient;
};

module.exports = { getStripeClient };
