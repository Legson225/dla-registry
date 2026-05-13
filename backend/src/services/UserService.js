const { User, ApiKey, AuditLog } = require('../models');
const { NotFoundError, ConflictError, ValidationError } = require('../utils/errors');
const cache = require('../utils/cache');
const { CACHE_KEYS } = require('../utils/constants');
const logger = require('../utils/logger');
const crypto = require('crypto');

class UserService {
  static async create(data) {
    const existing = await User.findOne({ where: { email: data.email } });
    if (existing) throw new ConflictError('Email already registered');

    const user = await User.create({
      email: data.email.toLowerCase(),
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      emailVerificationToken: crypto.randomBytes(32).toString('hex'),
    });

    logger.info(`User registered: ${user.email}`);
    return user;
  }

  static async findById(id) {
    const user = await User.findByPk(id);
    if (!user) throw new NotFoundError('User');
    return user;
  }

  static async findByEmail(email) {
    return User.findOne({ where: { email: email.toLowerCase() } });
  }

  static async update(id, data) {
    const user = await this.findById(id);
    const allowed = ['firstName', 'lastName', 'metadata'];
    const filtered = Object.fromEntries(Object.entries(data).filter(([k]) => allowed.includes(k)));
    await user.update(filtered);
    await cache.del(CACHE_KEYS.user(id));
    return user;
  }

  static async changePassword(id, currentPassword, newPassword) {
    const user = await User.findByPk(id);
    if (!user) throw new NotFoundError('User');

    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) throw new ValidationError('Current password is incorrect');

    await user.update({ password: newPassword });
    await cache.del(CACHE_KEYS.user(id));
    logger.info(`Password changed for user ${id}`);
    return true;
  }

  static async createApiKey(userId, data) {
    const { key, hash, prefix } = ApiKey.generateKey();
    const apiKey = await ApiKey.create({
      userId,
      name: data.name,
      keyHash: hash,
      keyPrefix: prefix,
      scopes: data.scopes || ['validate'],
      expiresAt: data.expiresAt,
    });

    await AuditLog.create({
      userId,
      action: 'API_KEY_CREATED',
      resource: 'ApiKey',
      resourceId: apiKey.id,
      details: { name: data.name, prefix },
    });

    // Return the raw key ONLY on creation (won't be visible again)
    return { ...apiKey.toJSON(), key };
  }

  static async revokeApiKey(id, userId) {
    const apiKey = await ApiKey.findOne({ where: { id, userId } });
    if (!apiKey) throw new NotFoundError('API Key');
    await apiKey.update({ isActive: false });
    await cache.del(CACHE_KEYS.apiKey(apiKey.keyHash));
    return true;
  }

  static async listApiKeys(userId) {
    return ApiKey.findAll({
      where: { userId, isActive: true },
      attributes: { exclude: ['keyHash'] },
      order: [['createdAt', 'DESC']],
    });
  }

  static async getProfile(userId) {
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password', 'refreshToken', 'emailVerificationToken', 'passwordResetToken'] },
    });
    if (!user) throw new NotFoundError('User');
    return user;
  }

  static async adminList(options = {}) {
    const { page = 1, limit = 20, role, tier, search } = options;
    const where = {};
    if (role) where.role = role;
    if (tier) where.tier = tier;

    const { Op } = require('sequelize');
    if (search) {
      where[Op.or] = [
        { email: { [Op.iLike]: `%${search}%` } },
        { firstName: { [Op.iLike]: `%${search}%` } },
        { lastName: { [Op.iLike]: `%${search}%` } },
      ];
    }

    return User.findAndCountAll({
      where,
      attributes: { exclude: ['password', 'refreshToken'] },
      order: [['createdAt', 'DESC']],
      limit: Math.min(limit, 100),
      offset: (page - 1) * limit,
    });
  }
}

module.exports = UserService;
