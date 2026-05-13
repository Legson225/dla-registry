const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const { authenticate } = require('../middleware/auth.middleware');
const { validateBody } = require('../middleware/validator.middleware');
const { authRateLimiter } = require('../middleware/rateLimiter.middleware');
const {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
} = require('../utils/validators');

// Public routes
router.post('/register', authRateLimiter, validateBody(registerSchema), AuthController.register);
router.post('/login', authRateLimiter, validateBody(loginSchema), AuthController.login);
router.post('/refresh', validateBody(refreshTokenSchema), AuthController.refresh);
router.post('/forgot-password', authRateLimiter, AuthController.forgotPassword);
router.post('/reset-password', AuthController.resetPassword);

// Protected routes
router.use(authenticate);
router.post('/logout', AuthController.logout);
router.get('/me', AuthController.me);
router.put('/profile', AuthController.updateProfile);
router.put('/change-password', AuthController.changePassword);

module.exports = router;
