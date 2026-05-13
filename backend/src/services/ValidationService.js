const { License, Validation } = require('../models');
const cache = require('../utils/cache');
const { CACHE_KEYS, CACHE_TTL, LICENSE_STATUS } = require('../utils/constants');
const logger = require('../utils/logger');

class ValidationService {
  static async validate(licenseKey, appId, ipAddress, userAgent, metadata = {}) {
    const cacheKey = CACHE_KEYS.license(licenseKey);

    // Try cache
    let license = await cache.get(cacheKey);
    let fromCache = true;

    if (!license) {
      fromCache = false;
      license = await License.findOne({ where: { licenseKey } });
    }

    const result = {
      valid: false,
      licenseKey,
      tier: null,
      reason: null,
      expiresAt: null,
      features: [],
      metadata: {},
    };

    if (!license) {
      result.reason = 'LICENSE_NOT_FOUND';
      await this.logValidation(null, appId, ipAddress, userAgent, false, result.reason, metadata);
      return result;
    }

    const licenseData = fromCache ? license : license.toJSON ? license.toJSON() : license;

    // Check status
    if (licenseData.status === LICENSE_STATUS.REVOKED) {
      result.reason = 'LICENSE_REVOKED';
    } else if (licenseData.status === LICENSE_STATUS.SUSPENDED) {
      result.reason = 'LICENSE_SUSPENDED';
    } else if (licenseData.status === LICENSE_STATUS.INACTIVE) {
      result.reason = 'LICENSE_INACTIVE';
    } else if (licenseData.expiresAt && new Date(licenseData.expiresAt) < new Date()) {
      result.reason = 'LICENSE_EXPIRED';
      // Update status in DB (fire and forget)
      if (!fromCache) {
        License.update({ status: 'EXPIRED' }, { where: { licenseKey } }).catch(() => {});
      }
    } else if (licenseData.status === LICENSE_STATUS.ACTIVE) {
      result.valid = true;
      result.tier = licenseData.tier;
      result.expiresAt = licenseData.expiresAt;
      result.features = licenseData.features || [];
      result.metadata = licenseData.metadata || {};

      // Cache valid license
      if (!fromCache) {
        await cache.set(cacheKey, licenseData, CACHE_TTL.LICENSE_VALIDATION);
      }

      // Update last validated (fire and forget)
      if (!fromCache) {
        License.update({ lastValidatedAt: new Date() }, { where: { licenseKey } }).catch(() => {});
      }
    } else {
      result.reason = 'LICENSE_INVALID_STATUS';
    }

    // Log validation
    await this.logValidation(licenseData.id, appId, ipAddress, userAgent, result.valid, result.reason, metadata);

    return result;
  }

  static async logValidation(licenseId, appId, ipAddress, userAgent, isValid, reason, metadata) {
    try {
      if (licenseId) {
        await Validation.create({
          licenseId,
          appId,
          ipAddress,
          userAgent,
          isValid,
          reason,
          metadata,
        });
      }
    } catch (err) {
      logger.warn('Failed to log validation:', err.message);
    }
  }

  static async getValidationHistory(licenseId, options = {}) {
    const { page = 1, limit = 50 } = options;
    const { count, rows } = await Validation.findAndCountAll({
      where: { licenseId },
      order: [['createdAt', 'DESC']],
      limit: Math.min(limit, 200),
      offset: (page - 1) * limit,
    });
    return { validations: rows, total: count, page };
  }

  static async getStats(licenseId) {
    const [total, valid, invalid] = await Promise.all([
      Validation.count({ where: { licenseId } }),
      Validation.count({ where: { licenseId, isValid: true } }),
      Validation.count({ where: { licenseId, isValid: false } }),
    ]);
    return { total, valid, invalid, failureRate: total > 0 ? (invalid / total * 100).toFixed(1) : 0 };
  }
}

module.exports = ValidationService;
