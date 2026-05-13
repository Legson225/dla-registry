// ─── DLA REGISTRY v2.2.9 — PaymentController (GDL) ──────────────────────────
// Migration complète : Stripe + KkiaPay → DJOLOG (GDL) BNB Smart Chain

const GDLPaymentService = require('../services/GDLPaymentService');
const UserService       = require('../services/UserService');

class PaymentController {

  /**
   * GET /api/v1/payments/plans
   * Retourne les plans disponibles et leurs prix en GDL.
   * Public (pas d'auth requise).
   */
  static async getPlans(req, res, next) {
    try {
      const plans = GDLPaymentService.getPlanPrices();
      res.json({ success: true, data: plans });
    } catch (err) { next(err); }
  }

  /**
   * POST /api/v1/payments/initiate
   * Initie un paiement GDL — retourne l'adresse wallet et le montant à envoyer.
   * Body : { plan: 'PREMIUM'|'ENTERPRISE'|'LIFETIME', billingPeriod: 'monthly'|'annual' }
   */
  static async initiatePayment(req, res, next) {
    try {
      const { plan, billingPeriod = 'monthly' } = req.body;

      if (!plan) {
        return res.status(400).json({
          success: false,
          error: { message: 'Champ requis : plan (PREMIUM, ENTERPRISE ou LIFETIME)' },
        });
      }

      const result = await GDLPaymentService.initiatePayment(req.userId, { plan, billingPeriod });

      res.json({
        success: true,
        message: `Paiement initié. Envoyez ${result.amount} GDL à l'adresse indiquée.`,
        data:    result,
      });
    } catch (err) { next(err); }
  }

  /**
   * POST /api/v1/payments/confirm
   * Confirme un paiement après envoi des GDL — vérifie on-chain via TX Hash.
   * Body : { txHash: '0x...', reference: 'DLA-xxx-xxx-xxx' }
   */
  static async confirmPayment(req, res, next) {
    try {
      const { txHash, reference } = req.body;

      if (!txHash || !reference) {
        return res.status(400).json({
          success: false,
          error: { message: 'Champs requis : txHash (0x...) et reference (DLA-xxx)' },
        });
      }

      const result = await GDLPaymentService.confirmPayment(req.userId, { txHash, reference });
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }

  /**
   * POST /api/v1/payments/subscribe  (alias rétrocompatible)
   * Même que initiatePayment — conservé pour ne pas casser les intégrations existantes.
   * Body : { plan: 'PREMIUM'|'ENTERPRISE'|'LIFETIME', billingPeriod?: 'monthly'|'annual' }
   */
  static async subscribe(req, res, next) {
    try {
      const { plan, billingPeriod = 'monthly' } = req.body;

      if (!plan) {
        return res.status(400).json({
          success: false,
          error: { message: 'Champ requis : plan (PREMIUM, ENTERPRISE ou LIFETIME)' },
        });
      }

      const result = await GDLPaymentService.initiatePayment(req.userId, { plan, billingPeriod });

      res.json({
        success: true,
        message: `Envoyez ${result.amount} GDL à l'adresse de réception DLA Registry pour activer le plan ${plan}.`,
        data: {
          ...result,
          // Champs conservés pour rétrocompatibilité frontend
          gateway:    'gdl',
          paymentUrl: null,  // Plus de redirection externe (Stripe/KkiaPay supprimés)
          qrData:     `gdl:${result.walletAddress}?amount=${result.amount}&ref=${result.reference}`,
        },
      });
    } catch (err) { next(err); }
  }

  /**
   * GET /api/v1/payments/history
   * Historique des paiements GDL de l'utilisateur connecté.
   */
  static async getHistory(req, res, next) {
    try {
      const { count, rows } = await GDLPaymentService.getPaymentHistory(req.userId, req.query);
      res.json({
        success: true,
        data: {
          payments: rows,
          total:    count,
          currency: 'GDL',
          network:  process.env.BSC_CHAIN_ID === '97' ? 'BSC Testnet' : 'BSC Mainnet',
        },
      });
    } catch (err) { next(err); }
  }

  /**
   * GET /api/v1/payments/subscription
   * Abonnement GDL actif de l'utilisateur connecté.
   */
  static async getSubscription(req, res, next) {
    try {
      const subscription = await GDLPaymentService.getSubscription(req.userId);
      res.json({ success: true, data: { subscription } });
    } catch (err) { next(err); }
  }

  /**
   * GET /api/v1/payments/wallet
   * Retourne l'adresse wallet GDL de réception DLA Registry (public).
   */
  static async getWalletInfo(req, res, next) {
    try {
      res.json({
        success: true,
        data: {
          walletAddress:   process.env.GDL_WALLET_ADDRESS,
          contractAddress: process.env.GDL_CONTRACT_ADDRESS,
          network:         process.env.BSC_CHAIN_ID === '97' ? 'BSC Testnet (Chain 97)' : 'BSC Mainnet (Chain 56)',
          chainId:         parseInt(process.env.BSC_CHAIN_ID || '56'),
          symbol:          'GDL',
          tokenName:       'DJOLOG',
          ecosystem:       'DJOLOGBAHA™',
          levee: {
            description: 'Système LEVEE DJOLOGBAHA™',
            dev:         `${process.env.LEVEE_DEV_RATE || 2}% → Développement`,
            charity:     `${process.env.LEVEE_CHARITY_RATE || 1}% → Charité`,
          },
          explorer: process.env.BSC_CHAIN_ID === '97'
            ? `https://testnet.bscscan.com/token/${process.env.GDL_CONTRACT_ADDRESS}`
            : `https://bscscan.com/token/${process.env.GDL_CONTRACT_ADDRESS}`,
        },
      });
    } catch (err) { next(err); }
  }

  // ── API Keys (inchangé) ────────────────────────────────────────────────────

  static async createApiKey(req, res, next) {
    try {
      const apiKey = await UserService.createApiKey(req.userId, req.body);
      res.status(201).json({
        success: true,
        message: 'API key created. Save the key now - it will not be shown again.',
        data: { apiKey },
      });
    } catch (err) { next(err); }
  }

  static async listApiKeys(req, res, next) {
    try {
      const apiKeys = await UserService.listApiKeys(req.userId);
      res.json({ success: true, data: { apiKeys } });
    } catch (err) { next(err); }
  }

  static async revokeApiKey(req, res, next) {
    try {
      await UserService.revokeApiKey(req.params.id, req.userId);
      res.json({ success: true, message: 'API key revoked' });
    } catch (err) { next(err); }
  }
}

module.exports = PaymentController;
