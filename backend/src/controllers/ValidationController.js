const ValidationService = require('../services/ValidationService');

class ValidationController {
  static async validate(req, res, next) {
    try {
      const { licenseKey, appId, metadata } = req.body;
      const ipAddress = req.ip || req.headers['x-forwarded-for'];
      const userAgent = req.get('user-agent');

      const result = await ValidationService.validate(licenseKey, appId, ipAddress, userAgent, metadata);

      res.status(result.valid ? 200 : 422).json({
        success: true,
        data: result,
      });
    } catch (err) { next(err); }
  }

  static async getHistory(req, res, next) {
    try {
      const { id } = req.params;
      const result = await ValidationService.getValidationHistory(id, req.query);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  static async getStats(req, res, next) {
    try {
      const { id } = req.params;
      const stats = await ValidationService.getStats(id);
      res.json({ success: true, data: { stats } });
    } catch (err) { next(err); }
  }
}

module.exports = ValidationController;
