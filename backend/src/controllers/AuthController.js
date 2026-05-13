const UserService = require('../services/UserService');
const EmailService = require('../services/EmailService');
const { generateTokenPair, verifyToken } = require('../utils/jwt');
const { User, AuditLog } = require('../models');
const { AuthenticationError, ValidationError, NotFoundError } = require('../utils/errors');
const crypto = require('crypto');
const logger = require('../utils/logger');

class AuthController {
  static async register(req, res, next) {
    try {
      const { email, password, firstName, lastName } = req.body;
      const user = await UserService.create({ email, password, firstName, lastName });
      const tokens = generateTokenPair(user);

      await user.update({ refreshToken: tokens.refreshToken });

      // Send welcome email (non-blocking)
      EmailService.sendWelcome(user).catch(() => {});

      await AuditLog.create({
        userId: user.id,
        action: 'USER_REGISTERED',
        resource: 'User',
        resourceId: user.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.status(201).json({
        success: true,
        message: 'Registration successful',
        data: {
          user: user.toJSON(),
          ...tokens,
        },
      });
    } catch (err) {
      next(err);
    }
  }

  static async login(req, res, next) {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ where: { email: email.toLowerCase() } });

      if (!user || !(await user.comparePassword(password))) {
        await AuditLog.create({
          action: 'LOGIN_FAILED',
          resource: 'Auth',
          ipAddress: req.ip,
          userAgent: req.get('user-agent'),
          details: { email },
          status: 'FAILURE',
        });
        throw new AuthenticationError('Invalid email or password');
      }

      if (!user.isActive) throw new AuthenticationError('Account is deactivated');

      const tokens = generateTokenPair(user);
      await user.update({ refreshToken: tokens.refreshToken, lastLoginAt: new Date() });

      await AuditLog.create({
        userId: user.id,
        action: 'USER_LOGIN',
        resource: 'Auth',
        resourceId: user.id,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });

      res.json({
        success: true,
        data: { user: user.toJSON(), ...tokens },
      });
    } catch (err) {
      next(err);
    }
  }

  static async refresh(req, res, next) {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) throw new AuthenticationError('Refresh token required');

      const decoded = verifyToken(refreshToken);
      const user = await User.findByPk(decoded.userId);

      if (!user || user.refreshToken !== refreshToken) {
        throw new AuthenticationError('Invalid refresh token');
      }

      const tokens = generateTokenPair(user);
      await user.update({ refreshToken: tokens.refreshToken });

      res.json({ success: true, data: tokens });
    } catch (err) {
      next(err);
    }
  }

  static async logout(req, res, next) {
    try {
      await User.update({ refreshToken: null }, { where: { id: req.userId } });
      res.json({ success: true, message: 'Logged out successfully' });
    } catch (err) {
      next(err);
    }
  }

  static async me(req, res, next) {
    try {
      const user = await UserService.getProfile(req.userId);
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  }

  static async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      const user = await User.findOne({ where: { email: email.toLowerCase() } });

      // Don't reveal if user exists
      if (user) {
        const token = crypto.randomBytes(32).toString('hex');
        const expires = new Date(Date.now() + 3600000); // 1 hour
        await user.update({ passwordResetToken: token, passwordResetExpires: expires });
        await EmailService.sendPasswordReset(user, token);
      }

      res.json({ success: true, message: 'If that email exists, a reset link has been sent' });
    } catch (err) {
      next(err);
    }
  }

  static async resetPassword(req, res, next) {
    try {
      const { token, password } = req.body;
      const user = await User.findOne({
        where: {
          passwordResetToken: token,
          passwordResetExpires: { [require('sequelize').Op.gt]: new Date() },
        },
      });

      if (!user) throw new ValidationError('Invalid or expired reset token');
      await user.update({ password, passwordResetToken: null, passwordResetExpires: null });

      res.json({ success: true, message: 'Password reset successfully' });
    } catch (err) {
      next(err);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const user = await UserService.update(req.userId, req.body);
      res.json({ success: true, data: { user } });
    } catch (err) {
      next(err);
    }
  }

  static async changePassword(req, res, next) {
    try {
      const { currentPassword, newPassword } = req.body;
      await UserService.changePassword(req.userId, currentPassword, newPassword);
      res.json({ success: true, message: 'Password changed successfully' });
    } catch (err) {
      next(err);
    }
  }
}

module.exports = AuthController;
