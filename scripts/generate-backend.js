#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  blue: '\x1b[34m',
  yellow: '\x1b[33m',
  red: '\x1b[31m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  warn: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`)
};

function createFile(filePath, content) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, content.trim(), 'utf8');
  log.success(`Created: ${filePath}`);
}

const BASE_PATH = process.cwd();
const BACKEND_PATH = path.join(BASE_PATH, 'backend', 'src');

console.log('\n🚀 Generating remaining backend files...\n');

// ============================================================================
// ROUTES
// ============================================================================

log.info('Generating Routes...');

// auth.routes.js
createFile(path.join(BACKEND_PATH, 'routes', 'auth.routes.js'), `
const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const { authenticate } = require('../middleware/auth.middleware');
const { validateBody } = require('../middleware/validator.middleware');
const { authRateLimiter } = require('../middleware/rateLimiter.middleware');
const { registerSchema, loginSchema, refreshTokenSchema } = require('../utils/validators');

router.post('/register', authRateLimiter, validateBody(registerSchema), AuthController.register);
router.post('/login', authRateLimiter, validateBody(loginSchema), AuthController.login);
router.post('/logout', authenticate, AuthController.logout);
router.post('/refresh', validateBody(refreshTokenSchema), AuthController.refresh);
router.post('/forgot-password', authRateLimiter, AuthController.forgotPassword);
router.post('/reset-password', AuthController.resetPassword);
router.post('/verify-email', AuthController.verifyEmail);
router.get('/me', authenticate, AuthController.getProfile);

module.exports = router;
`);

// licenses.routes.js
createFile(path.join(BACKEND_PATH, 'routes', 'licenses.routes.js'), `
const express = require('express');
const router = express.Router();
const LicenseController = require('../controllers/LicenseController');
const { authenticate, checkRole } = require('../middleware/auth.middleware');
const { validateBody, validateParams } = require('../middleware/validator.middleware');
const { createLicenseSchema, updateLicenseSchema } = require('../utils/validators');
const Joi = require('joi');

const idSchema = Joi.object({ id: Joi.number().integer().positive().required() });

router.get('/', authenticate, LicenseController.getUserLicenses);
router.post('/', authenticate, checkRole(['ADMIN']), validateBody(createLicenseSchema), LicenseController.createLicense);
router.get('/:id', authenticate, validateParams(idSchema), LicenseController.getLicenseById);
router.put('/:id', authenticate, validateParams(idSchema), validateBody(updateLicenseSchema), LicenseController.updateLicense);
router.delete('/:id', authenticate, checkRole(['ADMIN']), validateParams(idSchema), LicenseController.revokeLicense);
router.post('/:id/activate', authenticate, validateParams(idSchema), LicenseController.activateLicense);
router.post('/:id/deactivate', authenticate, validateParams(idSchema), LicenseController.deactivateLicense);
router.get('/:id/validations', authenticate, validateParams(idSchema), LicenseController.getValidations);

module.exports = router;
`);

// validations.routes.js
createFile(path.join(BACKEND_PATH, 'routes', 'validations.routes.js'), `
const express = require('express');
const router = express.Router();
const ValidationController = require('../controllers/ValidationController');
const { authenticateApiKey } = require('../middleware/auth.middleware');
const { validationRateLimiter } = require('../middleware/rateLimiter.middleware');
const { validateBody } = require('../middleware/validator.middleware');
const { validateLicenseSchema } = require('../utils/validators');

router.post('/', authenticateApiKey, validationRateLimiter, validateBody(validateLicenseSchema), ValidationController.validateLicense);
router.get('/', authenticateApiKey, ValidationController.getValidations);
router.get('/:id', authenticateApiKey, ValidationController.getValidationById);

module.exports = router;
`);

// payments.routes.js
createFile(path.join(BACKEND_PATH, 'routes', 'payments.routes.js'), `
const express = require('express');
const router = express.Router();
const PaymentController = require('../controllers/PaymentController');
const { authenticate } = require('../middleware/auth.middleware');
const { paymentRateLimiter } = require('../middleware/rateLimiter.middleware');
const { validateBody } = require('../middleware/validator.middleware');
const { createCheckoutSchema } = require('../utils/validators');

router.post('/checkout', authenticate, paymentRateLimiter, validateBody(createCheckoutSchema), PaymentController.createCheckout);
router.get('/', authenticate, PaymentController.getPayments);
router.get('/:id', authenticate, PaymentController.getPaymentById);
router.post('/:id/refund', authenticate, PaymentController.requestRefund);

module.exports = router;
`);

// webhooks.routes.js
createFile(path.join(BACKEND_PATH, 'routes', 'webhooks.routes.js'), `
const express = require('express');
const router = express.Router();
const WebhookController = require('../controllers/WebhookController');

router.post('/stripe', express.raw({ type: 'application/json' }), WebhookController.stripeWebhook);
router.post('/paypal', WebhookController.paypalWebhook);

module.exports = router;
`);

// chat.routes.js
createFile(path.join(BACKEND_PATH, 'routes', 'chat.routes.js'), `
const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth.middleware');
const { chatRateLimiter } = require('../middleware/rateLimiter.middleware');

// Chat routes - TODO: Implement controllers
router.post('/message', authenticate, chatRateLimiter, (req, res) => {
  res.json({ success: true, message: 'Chat endpoint - to be implemented' });
});

router.get('/conversations', authenticate, (req, res) => {
  res.json({ success: true, data: { conversations: [] } });
});

router.get('/conversations/:id', authenticate, (req, res) => {
  res.json({ success: true, data: { messages: [] } });
});

router.delete('/conversations/:id', authenticate, (req, res) => {
  res.json({ success: true, message: 'Conversation deleted' });
});

module.exports = router;
`);

// analytics.routes.js
createFile(path.join(BACKEND_PATH, 'routes', 'analytics.routes.js'), `
const express = require('express');
const router = express.Router();
const { authenticate, checkRole } = require('../middleware/auth.middleware');
const AnalyticsService = require('../services/AnalyticsService');
const { asyncHandler } = require('../middleware/errorHandler.middleware');

router.get('/overview', authenticate, asyncHandler(async (req, res) => {
  const overview = await AnalyticsService.getOverview();
  res.json({ success: true, data: overview });
}));

router.get('/revenue', authenticate, checkRole(['ADMIN']), asyncHandler(async (req, res) => {
  const stats = await AnalyticsService.getRevenueStats(req.query.period);
  res.json({ success: true, data: stats });
}));

router.get('/licenses', authenticate, checkRole(['ADMIN']), asyncHandler(async (req, res) => {
  const distribution = await AnalyticsService.getLicenseDistribution();
  res.json({ success: true, data: distribution });
}));

module.exports = router;
`);

// admin.routes.js
createFile(path.join(BACKEND_PATH, 'routes', 'admin.routes.js'), `
const express = require('express');
const router = express.Router();
const { authenticate, checkRole } = require('../middleware/auth.middleware');
const { asyncHandler } = require('../middleware/errorHandler.middleware');
const { User, License, Payment, AuditLog, ApiKey } = require('../models');

// All admin routes require ADMIN role
router.use(authenticate);
router.use(checkRole(['ADMIN', 'SUPER_ADMIN']));

router.get('/users', asyncHandler(async (req, res) => {
  const users = await User.findAll({ limit: 100, order: [['createdAt', 'DESC']] });
  res.json({ success: true, data: { users } });
}));

router.get('/licenses', asyncHandler(async (req, res) => {
  const licenses = await License.findAll({ limit: 100, order: [['createdAt', 'DESC']] });
  res.json({ success: true, data: { licenses } });
}));

router.get('/payments', asyncHandler(async (req, res) => {
  const payments = await Payment.findAll({ limit: 100, order: [['createdAt', 'DESC']] });
  res.json({ success: true, data: { payments } });
}));

router.get('/audit-logs', asyncHandler(async (req, res) => {
  const logs = await AuditLog.findAll({ limit: 100, order: [['createdAt', 'DESC']] });
  res.json({ success: true, data: { logs } });
}));

router.post('/api-keys', asyncHandler(async (req, res) => {
  const apiKey = await ApiKey.createNew(req.user.id, req.body.name, req.body.tier);
  res.json({ success: true, data: { apiKey } });
}));

router.get('/system-health', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      uptime: process.uptime(),
      memory: process.memoryUsage()
    }
  });
});

module.exports = router;
`);

// index.js (routes aggregator)
createFile(path.join(BACKEND_PATH, 'routes', 'index.js'), `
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

router.use('/auth', authRoutes);
router.use('/licenses', licenseRoutes);
router.use('/validations', validationRoutes);
router.use('/payments', paymentRoutes);
router.use('/webhooks', webhookRoutes);
router.use('/chat', chatRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
`);

log.success('All routes generated!');

// ============================================================================
// AGENTS IA
// ============================================================================

log.info('Generating AI Agents...');

// SupportAgent.js
createFile(path.join(BACKEND_PATH, 'agents', 'SupportAgent.js'), `
const { createMessage } = require('../config/anthropic');
const { ChatMessage } = require('../models');
const logger = require('../utils/logger');

class SupportAgent {
  constructor() {
    this.name = 'Support Agent';
    this.type = 'SUPPORT';
  }
  
  async chat(userId, message, conversationId, context = {}) {
    const startTime = Date.now();
    
    const systemPrompt = \`You are a helpful support agent for DLA Registry, a license management platform.
    
Your role is to:
- Help users with license activation
- Answer questions about pricing and features
- Troubleshoot common issues
- Guide users through the platform

Be professional, concise, and helpful. If you don't know something, be honest and suggest contacting human support.

User context: \${JSON.stringify(context)}\`;
    
    // Récupérer l'historique de conversation
    const history = await ChatMessage.getConversation(conversationId, 20);
    
    const messages = history.map(msg => ({
      role: msg.role.toLowerCase(),
      content: msg.content
    }));
    
    messages.push({
      role: 'user',
      content: message
    });
    
    try {
      const response = await createMessage(messages, systemPrompt);
      const assistantMessage = response.content[0].text;
      
      const latency = Date.now() - startTime;
      
      // Sauvegarder la réponse
      await ChatMessage.createAssistantMessage(
        userId,
        conversationId,
        assistantMessage,
        this.type,
        response.usage.output_tokens,
        latency
      );
      
      logger.logAIRequest(this.type, response.usage.output_tokens, latency);
      
      return assistantMessage;
    } catch (error) {
      logger.error('Support Agent error:', error);
      throw error;
    }
  }
}

module.exports = new SupportAgent();
`);

// LicenseManagerAgent.js
createFile(path.join(BACKEND_PATH, 'agents', 'LicenseManagerAgent.js'), `
const LicenseService = require('../services/LicenseService');
const NotificationService = require('../services/NotificationService');
const logger = require('../utils/logger');

class LicenseManagerAgent {
  constructor() {
    this.name = 'License Manager Agent';
    this.type = 'LICENSE_MANAGER';
  }
  
  async checkExpiringLicenses() {
    logger.info('Checking expiring licenses...');
    
    const expiringLicenses = await LicenseService.getExpiringLicenses(7);
    
    for (const license of expiringLicenses) {
      const daysRemaining = Math.ceil(
        (license.expiresAt - new Date()) / (1000 * 60 * 60 * 24)
      );
      
      await NotificationService.sendLicenseExpiring(
        license.userId,
        license,
        daysRemaining
      );
      
      logger.info('Expiring license notification sent', {
        licenseId: license.id,
        daysRemaining
      });
    }
    
    return expiringLicenses.length;
  }
  
  async renewSubscriptions() {
    logger.info('Checking subscriptions for renewal...');
    // TODO: Implement subscription renewal logic
    return 0;
  }
}

module.exports = new LicenseManagerAgent();
`);

// AgentOrchestrator.js
createFile(path.join(BACKEND_PATH, 'agents', 'AgentOrchestrator.js'), `
const SupportAgent = require('./SupportAgent');
const LicenseManagerAgent = require('./LicenseManagerAgent');
const { isAgentEnabled } = require('../config/anthropic');
const logger = require('../utils/logger');

class AgentOrchestrator {
  constructor() {
    this.agents = {
      SUPPORT: SupportAgent,
      LICENSE_MANAGER: LicenseManagerAgent
    };
  }
  
  async routeMessage(userId, message, conversationId, context = {}) {
    // Pour l'instant, router tout vers le Support Agent
    if (!isAgentEnabled('support')) {
      throw new Error('AI agents are disabled');
    }
    
    return await SupportAgent.chat(userId, message, conversationId, context);
  }
  
  async runScheduledJobs() {
    if (isAgentEnabled('licenseManager')) {
      try {
        await LicenseManagerAgent.checkExpiringLicenses();
      } catch (error) {
        logger.error('License Manager Agent error:', error);
      }
    }
  }
}

module.exports = new AgentOrchestrator();
`);

log.success('All AI agents generated!');

// ============================================================================
// JOBS
// ============================================================================

log.info('Generating Cron Jobs...');

createFile(path.join(BACKEND_PATH, 'jobs', 'scheduler.js'), `
const cron = require('node-cron');
const { config } = require('../config');
const AgentOrchestrator = require('../agents/AgentOrchestrator');
const logger = require('../utils/logger');

function startScheduler() {
  if (!config.cron.enabled) {
    logger.warn('Cron jobs disabled');
    return;
  }
  
  logger.info('Starting cron scheduler...');
  
  // Check expiring licenses every hour
  cron.schedule(config.cron.licenseExpirationCheck, async () => {
    logger.info('Running license expiration check...');
    try {
      await AgentOrchestrator.runScheduledJobs();
    } catch (error) {
      logger.error('License expiration check failed:', error);
    }
  });
  
  logger.success('Cron scheduler started successfully');
}

module.exports = { startScheduler };
`);

log.success('Cron jobs generated!');

// ============================================================================
// WEBSOCKET
// ============================================================================

log.info('Generating WebSocket server...');

createFile(path.join(BACKEND_PATH, 'websocket', 'server.js'), `
const { Server } = require('socket.io');
const { verifyToken } = require('../utils/jwt');
const { config } = require('../config');
const logger = require('../utils/logger');

let io = null;

function initializeWebSocket(httpServer) {
  io = new Server(httpServer, {
    path: config.websocket.path,
    cors: {
      origin: config.websocket.corsOrigin,
      credentials: true
    }
  });
  
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }
      
      const decoded = verifyToken(token);
      socket.userId = decoded.id;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });
  
  io.on('connection', (socket) => {
    logger.info('WebSocket client connected', { userId: socket.userId });
    
    socket.join(\`user:\${socket.userId}\`);
    
    socket.on('disconnect', () => {
      logger.info('WebSocket client disconnected', { userId: socket.userId });
    });
    
    socket.on('message:send', async (data) => {
      // Handle chat messages
      socket.emit('message:receive', { message: 'Echo: ' + data.message });
    });
  });
  
  logger.success('WebSocket server initialized');
  return io;
}

function getIO() {
  if (!io) {
    throw new Error('WebSocket not initialized');
  }
  return io;
}

module.exports = { initializeWebSocket, getIO };
`);

log.success('WebSocket server generated!');

log.success('All remaining backend files generated!');

module.exports = { createFile };