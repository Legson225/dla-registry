// ─── DLA REGISTRY v2.2.9 — LicenseService (migré GDL) ────────────────────────
// Ajouts : validation externe (WELE CREA et autres apps), source GDL, LIFETIME

const { v4: uuidv4 } = require('uuid');
const crypto   = require('crypto');
const { License, User, AuditLog } = require('../models');
const { NotFoundError, ValidationError, AuthorizationError } = require('../utils/errors');
const { TIER_LIMITS, LICENSE_STATUS, CACHE_KEYS, CACHE_TTL } = require('../utils/constants');
const cache  = require('../utils/cache');
const logger = require('../utils/logger');

// Durées de validité par défaut selon le plan
const DEFAULT_DURATION_DAYS = {
  FREE:       30,
  PREMIUM:    30,
  ENTERPRISE: 30,
  LIFETIME:   null, // Pas d'expiration
};

class LicenseService {

  // ── Génération clé de licence ───────────────────────────────────────────────
  static generateLicenseKey(tier = 'FREE') {
    const prefix = {
      FREE:       'DLA-F',
      PREMIUM:    'DLA-P',
      ENTERPRISE: 'DLA-E',
      LIFETIME:   'DLA-L',
    }[tier] || 'DLA-X';
    const random = crypto.randomBytes(12).toString('hex').toUpperCase();
    return `${prefix}-${random.slice(0,4)}-${random.slice(4,8)}-${random.slice(8,12)}-${random.slice(12,16)}`;
  }

  // ── Création de licence ─────────────────────────────────────────────────────
  static async create(userId, data) {
    const user = await User.findByPk(userId);
    if (!user) throw new NotFoundError('User');

    const tier   = (data.tier || user.tier || 'FREE').toUpperCase();
    const limits = TIER_LIMITS[tier] || TIER_LIMITS['FREE'];

    // Vérifier la limite de licences du plan
    if (limits.maxLicenses !== -1) {
      const count = await License.count({ where: { userId, deletedAt: null } });
      if (count >= limits.maxLicenses) {
        throw new ValidationError(`Limite de licences atteinte pour le plan ${tier} (max: ${limits.maxLicenses})`);
      }
    }

    // Calculer l'expiration
    let expiresAt = data.expiresAt;
    if (expiresAt === undefined) {
      const days = DEFAULT_DURATION_DAYS[tier];
      if (days !== null) {
        expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
      } else {
        expiresAt = null; // LIFETIME = pas d'expiration
      }
    }

    const licenseKey = this.generateLicenseKey(tier);
    const license = await License.create({
      userId,
      licenseKey,
      productName:    data.productName    || `DLA Registry — ${tier}`,
      productId:      data.productId      || null,
      tier,
      status:         LICENSE_STATUS.ACTIVE,
      maxActivations: data.maxActivations || limits.maxActivations || 5,
      activationCount: 0,
      expiresAt,
      features:       data.features || [],
      metadata: {
        ...(data.metadata || {}),
        // Traçabilité GDL
        paymentSource:  data.metadata?.source || 'manual',
        gdlTxHash:      data.metadata?.txHash || null,
        amountGDL:      data.metadata?.amountGDL || null,
        isLifetime:     tier === 'LIFETIME',
        ecosystem:      'DJOLOGBAHA™',
      },
      notes: data.notes || null,
    });

    await AuditLog.create({
      userId,
      action:     'LICENSE_CREATED',
      resource:   'License',
      resourceId: license.id,
      details: {
        licenseKey,
        tier:        license.tier,
        productName: license.productName,
        expiresAt:   license.expiresAt,
        source:      data.metadata?.source || 'manual',
        gdlTxHash:   data.metadata?.txHash || null,
      },
    });

    // Invalider le cache utilisateur
    await cache.del(CACHE_KEYS.license ? CACHE_KEYS.license(licenseKey) : `license:${licenseKey}`);

    logger.info(`Licence créée : ${licenseKey} | user=${userId} | tier=${tier} | expire=${expiresAt || 'jamais (LIFETIME)'}`);
    return license;
  }

  // ── Validation externe ──────────────────────────────────────────────────────
  // Appelée par WELE CREA, DJOLOGBAHA et toutes les apps clientes via API
  static async validateExternalLicense(licenseKey, { appId, domain } = {}) {
    const cacheKey = `license:validate:${licenseKey}`;
    const cached   = await cache.get(cacheKey).catch(() => null);
    if (cached) return JSON.parse(cached);

    const license = await License.findOne({
      where: { licenseKey },
      include: [{ model: User, attributes: ['id', 'email', 'tier', 'firstName', 'lastName'] }],
    });

    if (!license) {
      return { valid: false, reason: 'Licence introuvable', licenseKey };
    }

    // Vérifications
    if (license.status === LICENSE_STATUS.REVOKED) {
      return { valid: false, reason: 'Licence révoquée', licenseKey };
    }
    if (license.status === LICENSE_STATUS.SUSPENDED) {
      return { valid: false, reason: 'Licence suspendue', licenseKey };
    }
    if (license.expiresAt && new Date(license.expiresAt) < new Date()) {
      // Auto-expirer
      await license.update({ status: LICENSE_STATUS.EXPIRED });
      return { valid: false, reason: 'Licence expirée', licenseKey, expiresAt: license.expiresAt };
    }
    if (license.maxActivations > 0 && license.activationCount >= license.maxActivations) {
      return { valid: false, reason: 'Nombre maximum d\'activations atteint', licenseKey };
    }

    // Incrémenter les activations si appId fourni
    if (appId) {
      await license.increment('activationCount');
      await AuditLog.create({
        userId:     license.userId,
        action:     'LICENSE_VALIDATED',
        resource:   'License',
        resourceId: license.id,
        details:    { licenseKey, appId, domain: domain || null },
      }).catch(() => {}); // Non bloquant
    }

    const result = {
      valid:          true,
      licenseKey,
      appName:        license.productName,
      owner:          license.User
        ? `${license.User.firstName || ''} ${license.User.lastName || ''}`.trim() || license.User.email
        : 'DJOLOGBAHA™',
      plan:           license.tier,
      expiresAt:      license.expiresAt ? license.expiresAt.toISOString() : null,
      isLifetime:     !license.expiresAt || license.tier === 'LIFETIME',
      features:       license.features || [],
      activations:    { current: license.activationCount + (appId ? 1 : 0), max: license.maxActivations },
      ecosystem:      'DJOLOGBAHA™',
      validatedAt:    new Date().toISOString(),
    };

    // Mettre en cache 1 heure
    await cache.set(cacheKey, JSON.stringify(result), 'EX', 3600).catch(() => {});

    return result;
  }

  // ── CRUD standard ───────────────────────────────────────────────────────────
  static async findById(id, userId = null) {
    const where = { id };
    if (userId) where.userId = userId;
    const license = await License.findOne({ where });
    if (!license) throw new NotFoundError('License');
    return license;
  }

  static async findAll(userId, options = {}) {
    const { page = 1, limit = 20, status, tier, productName } = options;
    const where = { userId };
    if (status) where.status = status;
    if (tier)   where.tier   = tier.toUpperCase();

    const { Op } = require('sequelize');
    if (productName) where.productName = { [Op.iLike]: `%${productName}%` };

    const { count, rows } = await License.findAndCountAll({
      where,
      limit:  Math.min(parseInt(limit), 100),
      offset: (page - 1) * parseInt(limit),
      order:  [['createdAt', 'DESC']],
    });

    return { licenses: rows, total: count, page: parseInt(page), totalPages: Math.ceil(count / parseInt(limit)) };
  }

  static async update(id, userId, data) {
    const license = await this.findById(id, userId);
    await license.update(data);
    await cache.del(`license:${license.licenseKey}`).catch(() => {});
    await cache.del(`license:validate:${license.licenseKey}`).catch(() => {});
    return license;
  }

  static async revoke(id, userId, adminOverride = false) {
    const where = { id };
    if (!adminOverride) where.userId = userId;
    const license = await License.findOne({ where });
    if (!license) throw new NotFoundError('License');

    await license.update({ status: LICENSE_STATUS.REVOKED });
    await cache.del(`license:${license.licenseKey}`).catch(() => {});
    await cache.del(`license:validate:${license.licenseKey}`).catch(() => {});

    await AuditLog.create({
      userId,
      action:     'LICENSE_REVOKED',
      resource:   'License',
      resourceId: id,
      details:    { licenseKey: license.licenseKey, adminOverride },
    });

    logger.info(`Licence révoquée : ${license.licenseKey} | by user=${userId} | admin=${adminOverride}`);
    return license;
  }

  static async renew(id, userId, expiresAt) {
    const license = await this.findById(id, userId);

    // LIFETIME ne peut pas être renouvelée (déjà permanente)
    if (license.tier === 'LIFETIME' || !license.expiresAt) {
      throw new ValidationError('Les licences LIFETIME n\'ont pas d\'expiration — renouvellement inutile.');
    }

    await license.update({ expiresAt, status: LICENSE_STATUS.ACTIVE });
    await cache.del(`license:${license.licenseKey}`).catch(() => {});
    await cache.del(`license:validate:${license.licenseKey}`).catch(() => {});

    logger.info(`Licence renouvelée : ${license.licenseKey} | nouvelleExpiration=${expiresAt}`);
    return license;
  }

  static async getStats(userId) {
    const [total, active, expired, revoked, lifetime] = await Promise.all([
      License.count({ where: { userId } }),
      License.count({ where: { userId, status: 'ACTIVE' } }),
      License.count({ where: { userId, status: 'EXPIRED' } }),
      License.count({ where: { userId, status: 'REVOKED' } }),
      License.count({ where: { userId, tier: 'LIFETIME' } }),
    ]);
    return { total, active, expired, revoked, lifetime };
  }

  // ── Expiration automatique (appelée par le scheduler) ──────────────────────
  static async autoExpireLicenses() {
    const { Op } = require('sequelize');
    const expired = await License.findAll({
      where: {
        status:    LICENSE_STATUS.ACTIVE,
        expiresAt: { [Op.lt]: new Date() },
      },
    });
    for (const lic of expired) {
      await lic.update({ status: LICENSE_STATUS.EXPIRED });
      await cache.del(`license:validate:${lic.licenseKey}`).catch(() => {});
      logger.info(`Licence auto-expirée : ${lic.licenseKey}`);
    }
    return expired.length;
  }
}

module.exports = LicenseService;
