// ─── DLA REGISTRY v2.2.9 — Payment Routes (GDL) ──────────────────────────────
// Stripe et KkiaPay supprimés — Paiements GDL uniquement (BNB Smart Chain)

const express    = require('express');
const router     = express.Router();
const PaymentController = require('../controllers/PaymentController');
const { authenticate }  = require('../middleware/auth.middleware');
const { validateBody }  = require('../middleware/validator.middleware');
const { createApiKeySchema } = require('../utils/validators');
const { body, validationResult } = require('express-validator');

// ── Schémas de validation GDL ──────────────────────────────────────────────────
const initiatePaymentSchema = [
  body('plan')
    .notEmpty()
    .isIn(['PREMIUM', 'ENTERPRISE', 'LIFETIME', 'premium', 'enterprise', 'lifetime'])
    .withMessage('Plan invalide. Valeurs acceptées : PREMIUM, ENTERPRISE, LIFETIME'),
  body('billingPeriod')
    .optional()
    .isIn(['monthly', 'annual'])
    .withMessage('billingPeriod invalide. Valeurs acceptées : monthly, annual'),
];

const confirmPaymentSchema = [
  body('txHash')
    .notEmpty()
    .matches(/^0x[a-fA-F0-9]{64}$/)
    .withMessage('TX Hash invalide. Format attendu : 0x suivi de 64 caractères hexadécimaux'),
  body('reference')
    .notEmpty()
    .matches(/^DLA-\d+-[A-Z]+-\d+$/)
    .withMessage('Référence invalide. Format attendu : DLA-{userId}-{PLAN}-{timestamp}'),
];

// Middleware de validation inline
const validate = (schemas) => async (req, res, next) => {
  await Promise.all(schemas.map(s => s.run(req)));
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      error: {
        message: 'Données invalides',
        details: errors.array().map(e => ({ field: e.path, message: e.msg })),
      },
    });
  }
  next();
};

// ── Routes publiques (sans auth) ──────────────────────────────────────────────

// Informations sur les plans et prix GDL
router.get('/plans',  PaymentController.getPlans);

// Informations sur le wallet de réception GDL
router.get('/wallet', PaymentController.getWalletInfo);

// ── Routes protégées (auth requise) ───────────────────────────────────────────
router.use(authenticate);

// ── PAIEMENTS GDL ─────────────────────────────────────────────────────────────

// Initier un paiement — retourne l'adresse et le montant GDL à envoyer
router.post('/initiate',
  validate(initiatePaymentSchema),
  PaymentController.initiatePayment
);

// Confirmer un paiement — vérification on-chain via TX Hash
router.post('/confirm',
  validate(confirmPaymentSchema),
  PaymentController.confirmPayment
);

// Alias rétrocompatible (remplace POST /subscribe Stripe/KkiaPay)
router.post('/subscribe',
  validate(initiatePaymentSchema),
  PaymentController.subscribe
);

// ── CONSULTATION ──────────────────────────────────────────────────────────────

// Historique des paiements GDL
router.get('/history',      PaymentController.getHistory);

// Abonnement GDL actif
router.get('/subscription', PaymentController.getSubscription);

// ── API KEYS ──────────────────────────────────────────────────────────────────
router.get('/api-keys',          PaymentController.listApiKeys);
router.post('/api-keys',         validateBody(createApiKeySchema), PaymentController.createApiKey);
router.delete('/api-keys/:id',   PaymentController.revokeApiKey);

// ── Routes supprimées (Stripe + KkiaPay) ──────────────────────────────────────
// POST /checkout     → supprimé (était Stripe Checkout)
// POST /webhooks     → supprimé (était Stripe Webhook)
// POST /kkiapay/*    → supprimé (était KkiaPay)
// Ces routes retournent désormais un message d'information

router.post('/checkout', (req, res) => {
  res.status(410).json({
    success: false,
    message: 'Stripe Checkout supprimé. Utilisez POST /api/v1/payments/initiate pour payer en GDL.',
    newEndpoint: 'POST /api/v1/payments/initiate',
    docs: 'https://dla.djologbaha.com/docs/payments',
  });
});

router.all('/webhooks*', (req, res) => {
  res.status(410).json({
    success: false,
    message: 'Webhooks Stripe supprimés. Les paiements GDL sont vérifiés directement on-chain.',
    docs: 'https://dla.djologbaha.com/docs/payments',
  });
});

module.exports = router;
