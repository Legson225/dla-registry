const express = require('express');
const router = express.Router();
const AnalyticsController = require('../controllers/AnalyticsController');
const { authenticate } = require('../middleware/auth.middleware');

router.use(authenticate);

router.get('/dashboard', AnalyticsController.getDashboard);
router.get('/revenue', AnalyticsController.getRevenue);
router.get('/validations/:licenseId?', AnalyticsController.getValidationTrend);
router.get('/products', AnalyticsController.getTopProducts);

module.exports = router;
