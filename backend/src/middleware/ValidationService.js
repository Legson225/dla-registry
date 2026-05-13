const { Validation, License } = require('../models');
const { cacheGet, cacheSet } = require('../utils/cache');
const logger = require('../utils/logger');

class ValidationService {
  /**
   * Valider une licence (avec cache)
   */
  static async validateLicense(data) {
    const {
      licenseKey,
      appId,
      apiKeyId = null,
      ipAddress = null,
      userAgent = null,
      deviceFingerprint = null,
      metadata = {}
    } = data;

    const startTime = Date.now();

    // Clé de cache
    const cacheKey = `license:${licenseKey}:${appId}`;

    // Vérifier le cache d'abord
    let cachedResult = await cacheGet(cacheKey);
    
    if (cachedResult) {
      // Même si c'est en cache, logger la validation
      await this.logValidation({
        licenseId: cachedResult.licenseId,
        appId,
        apiKeyId,
        result: cachedResult.result,
        ipAddress,
        userAgent,
        deviceFingerprint,
        latencyMs: Date.now() - startTime
      });

      return {
        ...cachedResult,
        cached: true,
        latency: Date.now() - startTime
      };
    }

    // Chercher la licence
    const license = await License.findOne({
      where: { licenseKey, appId }
    });

    let result, isValid, licenseData;

    if (!license) {
      result = 'INVALID';
      isValid = false;
      licenseData = null;
    } else {
      // Vérifier la validité
      isValid = license.isValid();

      if (isValid) {
        result = 'VALID';
        licenseData = {
          licenseId: license.id,
          tier: license.tier,
          expiresAt: license.expiresAt,
          features: license.features,
          maxActivations: license.maxActivations,
          currentActivations: license.currentActivations,
          metadata: license.metadata
        };
      } else {
        // Déterminer la raison de l'invalidité
        if (license.status === 'REVOKED') {
          result = 'REVOKED';
        } else if (license.status === 'SUSPENDED') {
          result = 'SUSPENDED';
        } else if (license.isExpired()) {
          result = 'EXPIRED';
        } else {
          result = 'INVALID';
        }
        licenseData = null;
      }
    }

    const latency = Date.now() - startTime;

    // Logger la validation
    await this.logValidation({
      licenseId: license?.id || null,
      appId,
      apiKeyId,
      result,
      ipAddress,
      userAgent,
      deviceFingerprint,
      latencyMs: latency,
      metadata
    });

    const response = {
      valid: isValid,
      result,
      licenseId: license?.id || null,
      ...licenseData,
      latency,
      cached: false
    };

    // Mettre en cache (TTL: 5 minutes)
    await cacheSet(cacheKey, {
      valid: isValid,
      result,
      licenseId: license?.id || null,
      ...licenseData
    }, 300);

    logger.logValidation(licenseKey, result, latency);

    return response;
  }

  /**
   * Logger une validation
   */
  static async logValidation(data) {
    try {
      await Validation.create({
        licenseId: data.licenseId,
        appId: data.appId,
        apiKeyId: data.apiKeyId,
        result: data.result,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        deviceFingerprint: data.deviceFingerprint,
        latencyMs: data.latencyMs,
        metadata: data.metadata || {}
      });
    } catch (error) {
      logger.error('Failed to log validation:', error);
      // Ne pas bloquer la validation si le logging échoue
    }
  }

  /**
   * Obtenir les statistiques de validation pour une licence
   */
  static async getLicenseStats(licenseId, period = 'day') {
    return await Validation.getStatsByLicense(licenseId, period);
  }

  /**
   * Obtenir le taux de validation
   */
  static async getValidationRate(filters = {}) {
    return await Validation.getValidationRate(filters);
  }

  /**
   * Obtenir la latence moyenne
   */
  static async getAverageLatency(filters = {}) {
    return await Validation.getAverageLatency(filters);
  }

  /**
   * Obtenir l'historique des validations
   */
  static async getValidationHistory(filters = {}, pagination = {}) {
    const { page = 1, limit = 20 } = pagination;
    const offset = (page - 1) * limit;

    const where = {};

    if (filters.licenseId) {
      where.licenseId = filters.licenseId;
    }

    if (filters.appId) {
      where.appId = filters.appId;
    }

    if (filters.apiKeyId) {
      where.apiKeyId = filters.apiKeyId;
    }

    if (filters.result) {
      where.result = filters.result;
    }

    if (filters.startDate && filters.endDate) {
      where.createdAt = {
        [require('sequelize').Op.between]: [filters.startDate, filters.endDate]
      };
    }

    const { count, rows } = await Validation.findAndCountAll({
      where,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [
        {
          model: License,
          as: 'license',
          attributes: ['licenseKey', 'tier', 'status']
        }
      ]
    });

    return {
      total: count,
      page,
      limit,
      pages: Math.ceil(count / limit),
      data: rows
    };
  }

  /**
   * Détecter les validations suspectes
   */
  static async detectSuspiciousValidations(hours = 24) {
    const since = new Date();
    since.setHours(since.getHours() - hours);

    // Obtenir les validations récentes groupées par IP
    const validations = await Validation.findAll({
      where: {
        createdAt: {
          [require('sequelize').Op.gte]: since
        }
      },
      attributes: [
        'ipAddress',
        'licenseId',
        [require('sequelize').fn('COUNT', require('sequelize').col('id')), 'count']
      ],
      group: ['ipAddress', 'licenseId'],
      having: require('sequelize').literal('COUNT(id) > 100'),
      raw: true
    });

    return validations;
  }
}

module.exports = ValidationService;