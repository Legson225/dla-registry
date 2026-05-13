const express = require('express');
const router = express.Router();
const WebhookController = require('../controllers/WebhookController');

// Raw body required for Stripe signature verification
router.post('/stripe', express.raw({ type: 'application/json' }), WebhookController.stripeWebhook);

module.exports = router;
