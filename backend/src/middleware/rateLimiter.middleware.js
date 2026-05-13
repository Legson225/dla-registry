const rateLimit = require('express-rate-limit');
const { config } = require('../config');
const { RateLimitError } = require('../utils/errors');

const createLimiter = (options) => rateLimit({
  windowMs: config.security.rateLimitWindowMs,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => next(new RateLimitError('Too many requests, please try again later')),
  ...options,
});

// Global rate limiter
const globalRateLimiter = createLimiter({ max: 200 });

// Auth endpoints - strict
const authRateLimiter = createLimiter({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10,
  message: 'Too many auth attempts',
});

// API validation - by tier
const validationRateLimiter = (req, res, next) => {
  const tier = req.user?.tier || 'FREE';
  const limits = { FREE: 10, PREMIUM: 100, ENTERPRISE: 1000 };
  const max = limits[tier] || 10;
  return createLimiter({ max })(req, res, next);
};

// General API
const apiRateLimiter = createLimiter({ max: 100 });

// Admin - lenient
const adminRateLimiter = createLimiter({ max: 500 });

module.exports = {
  globalRateLimiter,
  authRateLimiter,
  validationRateLimiter,
  apiRateLimiter,
  adminRateLimiter,
};
