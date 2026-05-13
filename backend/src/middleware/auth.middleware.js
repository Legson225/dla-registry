const { verifyToken } = require('../utils/jwt');
const { AuthenticationError, AuthorizationError } = require('../utils/errors');
const { ApiKey, User } = require('../models');
const cache = require('../utils/cache');
const { CACHE_KEYS, CACHE_TTL } = require('../utils/constants');

// JWT Authentication
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Bearer token required');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    // Try cache first
    const cacheKey = CACHE_KEYS.user(decoded.userId);
    let user = await cache.get(cacheKey);

    if (!user) {
      user = await User.findByPk(decoded.userId, {
        attributes: { exclude: ['password', 'refreshToken'] },
      });
      if (user) {
        await cache.set(cacheKey, user.toJSON(), CACHE_TTL.USER_SESSION);
        user = user.toJSON();
      }
    }

    if (!user || !user.isActive) {
      throw new AuthenticationError('User not found or inactive');
    }

    req.user = user;
    req.userId = user.id;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new AuthenticationError('Invalid or expired token'));
    }
    next(error);
  }
};

// API Key Authentication
const authenticateApiKey = async (req, res, next) => {
  try {
    const apiKeyHeader = req.headers['x-api-key'];
    if (!apiKeyHeader) {
      throw new AuthenticationError('API key required (X-API-Key header)');
    }

    const { ApiKey: ApiKeyModel } = require('../models');
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256').update(apiKeyHeader).digest('hex');

    // Try cache
    const cacheKey = CACHE_KEYS.apiKey(hash);
    let apiKeyData = await cache.get(cacheKey);

    if (!apiKeyData) {
      const apiKey = await ApiKeyModel.findOne({
        where: { keyHash: hash, isActive: true },
        include: [{ model: require('../models').User, as: 'user', attributes: ['id', 'email', 'role', 'tier', 'isActive'] }],
      });

      if (!apiKey) throw new AuthenticationError('Invalid API key');
      if (apiKey.expiresAt && new Date() > apiKey.expiresAt) throw new AuthenticationError('API key expired');
      if (!apiKey.user || !apiKey.user.isActive) throw new AuthenticationError('Account inactive');

      apiKeyData = { apiKey: apiKey.toJSON(), user: apiKey.user.toJSON() };
      await cache.set(cacheKey, apiKeyData, CACHE_TTL.API_KEY);

      // Update last used (fire and forget)
      apiKey.update({ lastUsedAt: new Date(), requestCount: apiKey.requestCount + 1 }).catch(() => {});
    }

    req.user = apiKeyData.user;
    req.userId = apiKeyData.user.id;
    req.apiKey = apiKeyData.apiKey;
    next();
  } catch (error) {
    next(error);
  }
};

// JWT or API Key
const authenticateAny = async (req, res, next) => {
  if (req.headers['x-api-key']) {
    return authenticateApiKey(req, res, next);
  }
  return authenticate(req, res, next);
};

// Role authorization factory
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return next(new AuthenticationError());
  if (!roles.includes(req.user.role)) {
    return next(new AuthorizationError(`Role '${req.user.role}' is not authorized`));
  }
  next();
};

// Optional auth (no error if no token)
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();
  return authenticate(req, res, next);
};

module.exports = { authenticate, authenticateApiKey, authenticateAny, authorize, optionalAuth };
