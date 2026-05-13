const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/AdminController');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { adminRateLimiter } = require('../middleware/rateLimiter.middleware');

router.use(authenticate, authorize('ADMIN', 'SUPER_ADMIN'), adminRateLimiter);

router.get('/dashboard', AdminController.getDashboard);

// Users
router.get('/users', AdminController.listUsers);
router.get('/users/:id', AdminController.getUser);
router.put('/users/:id', AdminController.updateUser);

// Licenses
router.get('/licenses', AdminController.listLicenses);
router.post('/licenses/:id/revoke', require('../controllers/LicenseController').adminRevoke);

// Revenue
router.get('/revenue', AdminController.getRevenueStats);

// Remboursements
router.post('/refunds',         AdminController.processStripeRefund);
router.post('/refunds/kkiapay', AdminController.processKkiapayRefund);

// Audit
router.get('/audit-logs', AdminController.getAuditLogs);

// Cache management
router.post('/cache/flush', authorize('SUPER_ADMIN'), AdminController.flushCache);

module.exports = router;
