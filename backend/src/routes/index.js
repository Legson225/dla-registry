const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const licenseRoutes = require('./licenses.routes');
const validationRoutes = require('./validations.routes');
const paymentRoutes = require('./payments.routes');
const webhookRoutes = require('./webhooks.routes');
const chatRoutes = require('./chat.routes');
const analyticsRoutes = require('./analytics.routes');
const adminRoutes = require('./admin.routes');
const sdkRoutes    = require('./sdk.routes');

router.use('/auth', authRoutes);
router.use('/licenses', licenseRoutes);
router.use('/validations', validationRoutes);
router.use('/payments', paymentRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/chat', chatRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/admin', adminRoutes);
router.use('/sdk',   sdkRoutes);    // ← Endpoint universel pour toutes les apps

// API info
router.get('/', (req, res) => {
  res.json({
    name: 'DLA Registry API',
    version: '2.2.9',
    endpoints: {
      auth: '/api/v1/auth',
      licenses: '/api/v1/licenses',
      validations: '/api/v1/validations',
      payments: '/api/v1/payments',
      webhooks: '/api/v1/webhooks',
      chat: '/api/v1/chat',
      analytics: '/api/v1/analytics',
      admin: '/api/v1/admin',
      sdk:   '/api/v1/sdk',         // POST /validate, POST /deactivate, GET /products
    },
  });
});

module.exports = router;
