// ─── DLA REGISTRY v2.2.9 — License Routes (migré GDL) ────────────────────────

const express    = require('express');
const router     = express.Router();
const LicenseController  = require('../controllers/LicenseController');
const { authenticate }   = require('../middleware/auth.middleware');
const { validateBody }   = require('../middleware/validator.middleware');
const { createLicenseSchema, updateLicenseSchema } = require('../utils/validators');
const rateLimit  = require('express-rate-limit');

// Rate limiter spécifique pour la validation externe
// (appelée par WELE CREA, apps clientes, etc.)
const validateRateLimiter = rateLimit({
  windowMs: 60 * 1000,     // 1 minute
  max:      60,            // 60 validations/min par IP
  message:  { success: false, error: { message: 'Trop de requêtes de validation. Réessayez dans 1 minute.' } },
  standardHeaders: true,
  legacyHeaders:   false,
});

// ── Route publique — Validation externe ───────────────────────────────────────
// Appelée par WELE CREA et toutes les applications clientes DJOLOGBAHA™
// Ne nécessite pas d'auth utilisateur — utilise la clé DLA dans le header
// POST /api/v1/licenses/validate
router.post('/validate', validateRateLimiter, LicenseController.validateExternal);

// ── Routes protégées (auth utilisateur requise) ───────────────────────────────
router.use(authenticate);

router.get('/',             LicenseController.list);
router.post('/',            validateBody(createLicenseSchema), LicenseController.create);
router.get('/stats',        LicenseController.getStats);
router.get('/:id',          LicenseController.getById);
router.put('/:id',          validateBody(updateLicenseSchema), LicenseController.update);
router.post('/:id/revoke',  LicenseController.revoke);
router.post('/:id/renew',   LicenseController.renew);

module.exports = router;
