// ─── DLA REGISTRY v2.2.9 — LicenseController (migré GDL) ────────────────────

const LicenseService = require('../services/LicenseService');
const EmailService   = require('../services/EmailService');
const { User }       = require('../models');

class LicenseController {

  static async create(req, res, next) {
    try {
      const license = await LicenseService.create(req.userId, req.body);
      const user    = await User.findByPk(req.userId);
      if (user) EmailService.sendLicenseCreated(user, license).catch(() => {});
      res.status(201).json({ success: true, data: { license } });
    } catch (err) { next(err); }
  }

  static async list(req, res, next) {
    try {
      const result = await LicenseService.findAll(req.userId, req.query);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  static async getById(req, res, next) {
    try {
      const license = await LicenseService.findById(req.params.id, req.userId);
      res.json({ success: true, data: { license } });
    } catch (err) { next(err); }
  }

  static async update(req, res, next) {
    try {
      const license = await LicenseService.update(req.params.id, req.userId, req.body);
      res.json({ success: true, data: { license } });
    } catch (err) { next(err); }
  }

  static async revoke(req, res, next) {
    try {
      const license = await LicenseService.revoke(req.params.id, req.userId);
      res.json({ success: true, message: 'Licence révoquée avec succès', data: { license } });
    } catch (err) { next(err); }
  }

  static async renew(req, res, next) {
    try {
      const { expiresAt } = req.body;
      if (!expiresAt) {
        return res.status(400).json({ success: false, error: { message: 'expiresAt requis' } });
      }
      const license = await LicenseService.renew(req.params.id, req.userId, expiresAt);
      res.json({ success: true, data: { license } });
    } catch (err) { next(err); }
  }

  static async getStats(req, res, next) {
    try {
      const stats = await LicenseService.getStats(req.userId);
      res.json({ success: true, data: { stats } });
    } catch (err) { next(err); }
  }

  // ── Validation externe ──────────────────────────────────────────────────────
  // Endpoint public appelé par WELE CREA, DJOLOGBAHA apps, etc.
  // POST /api/v1/licenses/validate
  // Headers : Authorization: Bearer <DLA_LICENSE_KEY>
  //           X-App-ID: <appId>
  //           X-App-Name: <appName>
  // Body    : { licenseKey, domain }
  static async validateExternal(req, res, next) {
    try {
      const licenseKey = req.body.licenseKey || req.headers['x-license-key'];
      const appId      = req.headers['x-app-id']   || req.body.appId;
      const domain     = req.headers['x-domain']   || req.body.domain;

      if (!licenseKey) {
        return res.status(400).json({
          success: false,
          error: { message: 'licenseKey requis (body ou header X-License-Key)' },
        });
      }

      const result = await LicenseService.validateExternalLicense(licenseKey, { appId, domain });

      res.status(result.valid ? 200 : 403).json({
        success: result.valid,
        data:    result,
      });
    } catch (err) { next(err); }
  }

  // ── Admin routes ────────────────────────────────────────────────────────────
  static async adminGetById(req, res, next) {
    try {
      const license = await LicenseService.findById(req.params.id);
      res.json({ success: true, data: { license } });
    } catch (err) { next(err); }
  }

  static async adminRevoke(req, res, next) {
    try {
      const license = await LicenseService.revoke(req.params.id, req.userId, true);
      res.json({ success: true, message: 'Licence révoquée par admin', data: { license } });
    } catch (err) { next(err); }
  }
}

module.exports = LicenseController;
