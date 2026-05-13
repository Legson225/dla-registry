const express = require('express');
const router = express.Router();
const ValidationController = require('../controllers/ValidationController');
const { authenticateAny } = require('../middleware/auth.middleware');
const { validationRateLimiter } = require('../middleware/rateLimiter.middleware');
const { validateBody } = require('../middleware/validator.middleware');
const { validateLicenseSchema } = require('../utils/validators');

// Validate a license key (JWT or API Key)
router.post('/', authenticateAny, validationRateLimiter, validateBody(validateLicenseSchema), ValidationController.validate);

// History (requires JWT)
const { authenticate } = require('../middleware/auth.middleware');
router.get('/:id/history', authenticate, ValidationController.getHistory);
router.get('/:id/stats', authenticate, ValidationController.getStats);

module.exports = router;
