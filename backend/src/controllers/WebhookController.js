const { getStripeClient } = require('../config/stripe');
const PaymentService = require('../services/PaymentService');
const { config } = require('../config');
const logger = require('../utils/logger');

class WebhookController {
  static async stripeWebhook(req, res, next) {
    const stripe = getStripeClient();
    if (!stripe) {
      return res.status(503).json({ error: 'Payment service unavailable' });
    }

    const sig = req.headers['stripe-signature'];
    if (!sig || !config.stripe.webhookSecret) {
      return res.status(400).json({ error: 'Missing webhook signature' });
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, config.stripe.webhookSecret);
    } catch (err) {
      logger.error('Stripe webhook signature verification failed:', err.message);
      return res.status(400).json({ error: 'Webhook signature invalid' });
    }

    try {
      await PaymentService.handleWebhook(event);
      res.json({ received: true });
    } catch (err) {
      logger.error('Webhook processing error:', err.message);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  }
}

module.exports = WebhookController;
