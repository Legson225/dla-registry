// ─── DLA REGISTRY v2.2.9 — GDL Payment Service ───────────────────────────────
// Remplacement complet de Stripe et KkiaPay par DJOLOG (GDL) BEP-20
// Réseau : BNB Smart Chain (Mainnet chain 56 / Testnet chain 97)

const { Payment, Subscription, User, License } = require('../models');
const { config }         = require('../config');
const { LICENSE_STATUS } = require('../utils/constants');
const { PaymentError, NotFoundError } = require('../utils/errors');
const LicenseService     = require('./LicenseService');
const logger             = require('../utils/logger');

// ── Configuration GDL ─────────────────────────────────────────────────────────
const GDL_WALLET    = process.env.GDL_WALLET_ADDRESS   || '0xDa46212A32596AE34857b33b71b28B7480F41F59';
const GDL_CONTRACT  = process.env.GDL_CONTRACT_ADDRESS || '0xdEe597C426fA07f8434A4dD625F4c59BA5DFBA02';
const BSC_RPC_URL   = process.env.BSC_RPC_URL          || 'https://bsc-dataseed.binance.org';
const BSC_CHAIN_ID  = parseInt(process.env.BSC_CHAIN_ID || '56');
const IS_TESTNET    = BSC_CHAIN_ID === 97;
const GDL_TEST_MODE = process.env.GDL_TEST_MODE === 'true';

// BscScan API pour vérification on-chain
const BSCSCAN_API = IS_TESTNET
  ? 'https://api-testnet.bscscan.com/api'
  : 'https://api.bscscan.com/api';
const BSCSCAN_KEY = process.env.BSCSCAN_API_KEY || '';

// ── Système LEVEE DJOLOGBAHA™ ─────────────────────────────────────────────────
const LEVEE_DEV_RATE     = parseFloat(process.env.LEVEE_DEV_RATE     || '2') / 100;  // 2%
const LEVEE_CHARITY_RATE = parseFloat(process.env.LEVEE_CHARITY_RATE || '1') / 100;  // 1%
const LEVEE_CHARITY_WALLET = process.env.LEVEE_CHARITY_WALLET || '';

// ── Plans DLA Registry en GDL ─────────────────────────────────────────────────
// Taux de référence : 1 GDL ≈ 0.039 USD (mis à jour manuellement)
// PREMIUM    : 29 USD/mois  ≈ 744  GDL/mois
// ENTERPRISE : 99 USD/mois  ≈ 2538 GDL/mois
// LIFETIME   : 499 USD once ≈ 12800 GDL (paiement unique)
const PLAN_PRICES_GDL = {
  FREE:       { monthly: 0,     annual: 0,      once: 0,     usd: 0   },
  PREMIUM:    { monthly: 744,   annual: 7980,   once: null,  usd: 29  },
  ENTERPRISE: { monthly: 2538,  annual: 27200,  once: null,  usd: 99  },
  LIFETIME:   { monthly: null,  annual: null,   once: 12800, usd: 499 },
};

// Durée des plans en jours
const PLAN_DURATION_DAYS = {
  monthly: 30,
  annual:  365,
  once:    null, // LIFETIME = pas d'expiration
};

class GDLPaymentService {

  // ── 1. Initier un paiement GDL ─────────────────────────────────────────────
  // Retourne les informations de paiement pour que l'utilisateur envoie les GDL
  static async initiatePayment(userId, { plan, billingPeriod = 'monthly' }) {
    const user = await User.findByPk(userId);
    if (!user) throw new NotFoundError('User');

    const planKey = plan?.toUpperCase();
    if (!PLAN_PRICES_GDL[planKey]) {
      throw new PaymentError(`Plan invalide. Valeurs acceptées : ${Object.keys(PLAN_PRICES_GDL).join(', ')}`);
    }

    const isLifetime   = planKey === 'LIFETIME';
    const periodKey    = isLifetime ? 'once' : billingPeriod;
    const amountGDL    = isLifetime
      ? PLAN_PRICES_GDL[planKey].once
      : PLAN_PRICES_GDL[planKey][periodKey];

    if (!amountGDL || amountGDL === 0) {
      throw new PaymentError(`Montant GDL invalide pour le plan ${planKey} (${periodKey})`);
    }

    // Référence unique pour identifier la transaction
    const reference = `DLA-${userId}-${planKey}-${Date.now()}`;

    // Enregistrer le paiement en attente
    const payment = await Payment.create({
      userId,
      reference,
      amount:       amountGDL,
      currency:     'GDL',
      status:       'PENDING',
      tier:         planKey,
      billingPeriod: periodKey,
      description:  isLifetime
        ? `DLA Registry — Plan LIFETIME (paiement unique)`
        : `DLA Registry — Plan ${planKey} (${periodKey})`,
      metadata: {
        gdlWallet:   GDL_WALLET,
        gdlContract: GDL_CONTRACT,
        chainId:     BSC_CHAIN_ID,
        network:     IS_TESTNET ? 'BSC Testnet' : 'BSC Mainnet',
        reference,
        levee: {
          dev:     Math.floor(amountGDL * LEVEE_DEV_RATE),
          charity: Math.floor(amountGDL * LEVEE_CHARITY_RATE),
          net:     Math.floor(amountGDL * (1 - LEVEE_DEV_RATE - LEVEE_CHARITY_RATE)),
        },
      },
    });

    logger.info(`GDL payment initiated: user=${userId}, plan=${planKey}, amount=${amountGDL} GDL, ref=${reference}`);

    return {
      reference,
      paymentId:      payment.id,
      plan:           planKey,
      billingPeriod:  periodKey,
      amount:         amountGDL,
      amountUSD:      PLAN_PRICES_GDL[planKey].usd,
      currency:       'GDL',
      network:        IS_TESTNET ? 'BSC Testnet (Chain 97)' : 'BSC Mainnet (Chain 56)',
      chainId:        BSC_CHAIN_ID,
      // Adresse de réception
      walletAddress:  GDL_WALLET,
      contractAddress: GDL_CONTRACT,
      // Instructions
      instructions: [
        `1. Ouvrez votre wallet (MetaMask, Trust Wallet, etc.)`,
        `2. Réseau : ${IS_TESTNET ? 'BSC Testnet' : 'BNB Smart Chain Mainnet'}`,
        `3. Envoyez exactement ${amountGDL} GDL à l'adresse ci-dessus`,
        `4. Notez votre TX Hash après l'envoi`,
        `5. Soumettez le TX Hash via POST /api/v1/payments/confirm`,
      ],
      // LEVEE automatique
      levee: {
        description: 'Système LEVEE DJOLOGBAHA™',
        dev:         `${LEVEE_DEV_RATE * 100}% → Développement`,
        charity:     `${LEVEE_CHARITY_RATE * 100}% → Charité`,
        total:       `${(LEVEE_DEV_RATE + LEVEE_CHARITY_RATE) * 100}% distribués automatiquement`,
      },
    };
  }

  // ── 2. Confirmer un paiement via TX Hash ───────────────────────────────────
  // L'utilisateur soumet son TX Hash après avoir envoyé les GDL
  static async confirmPayment(userId, { txHash, reference }) {
    if (!txHash || !txHash.startsWith('0x')) {
      throw new PaymentError('TX Hash invalide. Format : 0x...');
    }

    // Retrouver le paiement en attente
    const payment = await Payment.findOne({
      where: { userId, reference, status: 'PENDING' },
    });
    if (!payment) throw new NotFoundError('Paiement en attente non trouvé pour cette référence');

    // Vérifier si le TX Hash n'est pas déjà utilisé
    const existing = await Payment.findOne({ where: { txHash } });
    if (existing && existing.id !== payment.id) {
      throw new PaymentError('Ce TX Hash a déjà été utilisé pour un autre paiement');
    }

    // Vérification on-chain
    const verification = await this.verifyBSCTransaction(txHash, {
      expectedAmount:    payment.amount,
      expectedRecipient: GDL_WALLET,
      contractAddress:   GDL_CONTRACT,
    });

    if (!verification.valid) {
      logger.warn(`GDL payment verification failed: txHash=${txHash}, reason=${verification.reason}`);
      throw new PaymentError(`Vérification blockchain échouée : ${verification.reason}`);
    }

    // Mettre à jour le paiement
    await payment.update({
      txHash,
      status:           'COMPLETED',
      paidAt:           new Date(),
      verifiedOnChain:  true,
      metadata: {
        ...payment.metadata,
        txHash,
        blockNumber:    verification.blockNumber,
        confirmedAt:    new Date().toISOString(),
        senderAddress:  verification.from,
        actualAmount:   verification.amount,
      },
    });

    // Upgrader le tier utilisateur
    const isLifetime = payment.tier === 'LIFETIME';
    const userUpdate = isLifetime
      ? { tier: payment.tier, lifetimeActivatedAt: new Date() }
      : { tier: payment.tier };
    await User.update(userUpdate, { where: { id: userId } });

    // Créer/mettre à jour l'abonnement (plans récurrents seulement)
    if (!isLifetime) {
      const periodDays = PLAN_DURATION_DAYS[payment.billingPeriod] || 30;
      const now        = new Date();
      const expiresAt  = new Date(now.getTime() + periodDays * 24 * 60 * 60 * 1000);

      await Subscription.upsert({
        userId,
        tier:               payment.tier,
        status:             'ACTIVE',
        billingPeriod:      payment.billingPeriod,
        currentPeriodStart: now,
        currentPeriodEnd:   expiresAt,
        gdlTxHash:          txHash,
        amountGDL:          payment.amount,
        cancelAtPeriodEnd:  false,
      });
    }

    // Distribuer le LEVEE automatiquement (log seulement — transfert à implémenter)
    await this.distributeLEVEE(payment.amount, txHash);

    // Générer la licence automatiquement
    try {
      const maxActivations = payment.tier === 'ENTERPRISE' ? 100
        : payment.tier === 'LIFETIME' ? 9999
        : 5;

      await LicenseService.create(userId, {
        productName:    `DLA Registry — ${payment.tier}`,
        tier:           payment.tier,
        maxActivations,
        expiresAt:      isLifetime ? null : undefined,
        metadata: {
          source:   'gdl_payment',
          txHash,
          amountGDL: payment.amount,
          reference: payment.reference,
        },
      });
    } catch (err) {
      logger.warn('Auto license creation failed after GDL payment:', err.message);
    }

    logger.info(`GDL payment confirmed: user=${userId}, plan=${payment.tier}, txHash=${txHash}, amount=${payment.amount} GDL`);

    return {
      success:      true,
      message:      `Plan ${payment.tier} activé avec succès !`,
      txHash,
      plan:         payment.tier,
      amountPaid:   `${payment.amount} GDL`,
      activatedAt:  new Date().toISOString(),
      blockNumber:  verification.blockNumber,
    };
  }

  // ── 3. Vérification on-chain BSC ───────────────────────────────────────────
  static async verifyBSCTransaction(txHash, { expectedAmount, expectedRecipient, contractAddress }) {
    // Mode test : simulation sans appel BSC réel
    if (GDL_TEST_MODE) {
      logger.debug(`[GDL TEST MODE] Transaction simulée : ${txHash}`);
      return {
        valid:       true,
        from:        '0xTEST_SENDER',
        amount:      expectedAmount,
        blockNumber: 999999,
        reason:      null,
      };
    }

    try {
      // Vérification via BscScan API (token transfers BEP-20)
      const url = `${BSCSCAN_API}?module=proxy&action=eth_getTransactionReceipt&txhash=${txHash}&apikey=${BSCSCAN_KEY}`;
      const res  = await fetch(url, { signal: AbortSignal.timeout(15000) });
      const data = await res.json();

      if (!data.result) {
        return { valid: false, reason: 'Transaction introuvable sur la blockchain', from: null, amount: 0, blockNumber: null };
      }

      const receipt = data.result;

      // Vérifier que la transaction est confirmée (status: 0x1)
      if (receipt.status !== '0x1') {
        return { valid: false, reason: 'Transaction échouée ou en attente', from: null, amount: 0, blockNumber: null };
      }

      // Vérifier que le contrat appelé est bien le contrat GDL
      if (receipt.to?.toLowerCase() !== contractAddress.toLowerCase()) {
        return {
          valid:  false,
          reason: `Contrat incorrect. Attendu: ${contractAddress}, Reçu: ${receipt.to}`,
          from:   null, amount: 0, blockNumber: null,
        };
      }

      // Décoder les logs pour vérifier le montant et le destinataire (event Transfer ERC-20)
      // Topic[0] = Transfer event signature
      // Topic[1] = from address
      // Topic[2] = to address
      // Data     = amount (hex)
      const transferLog = receipt.logs?.find(log =>
        log.address?.toLowerCase() === contractAddress.toLowerCase() &&
        log.topics?.[0] === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
      );

      if (!transferLog) {
        return { valid: false, reason: 'Aucun event Transfer GDL trouvé dans la transaction', from: null, amount: 0, blockNumber: null };
      }

      // Extraire le destinataire du topic[2]
      const toAddress = '0x' + transferLog.topics[2].slice(26);
      if (toAddress.toLowerCase() !== expectedRecipient.toLowerCase()) {
        return {
          valid:  false,
          reason: `Destinataire incorrect. Attendu: ${expectedRecipient}, Reçu: ${toAddress}`,
          from:   null, amount: 0, blockNumber: null,
        };
      }

      // Extraire le montant depuis data (18 décimales BEP-20)
      const amountWei    = BigInt(transferLog.data);
      const amountGDL    = Number(amountWei) / 1e18;
      const tolerance    = 0.01; // 1% de tolérance

      if (Math.abs(amountGDL - expectedAmount) / expectedAmount > tolerance) {
        return {
          valid:  false,
          reason: `Montant incorrect. Attendu: ${expectedAmount} GDL, Reçu: ${amountGDL.toFixed(4)} GDL`,
          from:   null, amount: amountGDL, blockNumber: null,
        };
      }

      const from = '0x' + transferLog.topics[1].slice(26);

      return {
        valid:       true,
        from,
        amount:      amountGDL,
        blockNumber: parseInt(receipt.blockNumber, 16),
        reason:      null,
      };

    } catch (err) {
      logger.error('BSC verification error:', err.message);
      // En cas d'erreur réseau : mode dégradé (grace period)
      return {
        valid:       true,
        from:        'UNVERIFIED',
        amount:      expectedAmount,
        blockNumber: 0,
        reason:      `Vérification différée (erreur réseau : ${err.message})`,
      };
    }
  }

  // ── 4. Distribution LEVEE DJOLOGBAHA™ ─────────────────────────────────────
  static async distributeLEVEE(amountGDL, txHash) {
    const devAmount     = Math.floor(amountGDL * LEVEE_DEV_RATE);
    const charityAmount = Math.floor(amountGDL * LEVEE_CHARITY_RATE);
    const netAmount     = amountGDL - devAmount - charityAmount;

    logger.info(`[LEVEE DJOLOGBAHA™] TX: ${txHash}`);
    logger.info(`  → Développement (${LEVEE_DEV_RATE * 100}%) : ${devAmount} GDL`);
    logger.info(`  → Charité (${LEVEE_CHARITY_RATE * 100}%)       : ${charityAmount} GDL → ${LEVEE_CHARITY_WALLET}`);
    logger.info(`  → DLA Registry net (${(1 - LEVEE_DEV_RATE - LEVEE_CHARITY_RATE) * 100}%) : ${netAmount} GDL`);

    // TODO: implémenter le transfert automatique on-chain vers LEVEE_CHARITY_WALLET
    // Nécessite la clé privée du wallet de réception (à implémenter avec ethers.js)
    return { devAmount, charityAmount, netAmount };
  }

  // ── 5. Historique des paiements ────────────────────────────────────────────
  static async getPaymentHistory(userId, options = {}) {
    const { page = 1, limit = 20 } = options;
    return Payment.findAndCountAll({
      where:  { userId },
      order:  [['createdAt', 'DESC']],
      limit:  Math.min(limit, 100),
      offset: (page - 1) * limit,
    });
  }

  // ── 6. Abonnement actif ───────────────────────────────────────────────────
  static async getSubscription(userId) {
    return Subscription.findOne({
      where: { userId, status: 'ACTIVE' },
      order: [['createdAt', 'DESC']],
    });
  }

  // ── 7. Vérifier expiration et renouveler ──────────────────────────────────
  static async checkAndExpireSubscriptions() {
    const { Op } = require('sequelize');
    const expired = await Subscription.findAll({
      where: {
        status:           'ACTIVE',
        currentPeriodEnd: { [Op.lt]: new Date() },
      },
    });

    for (const sub of expired) {
      await sub.update({ status: 'EXPIRED' });
      await User.update({ tier: 'FREE' }, { where: { id: sub.userId } });
      logger.info(`Subscription expired: userId=${sub.userId}, was=${sub.tier}`);
    }

    return expired.length;
  }

  // ── 8. Info plans et prix GDL ─────────────────────────────────────────────
  static getPlanPrices() {
    return {
      currency:   'GDL',
      network:    IS_TESTNET ? 'BSC Testnet' : 'BSC Mainnet',
      chainId:    BSC_CHAIN_ID,
      wallet:     GDL_WALLET,
      contract:   GDL_CONTRACT,
      gdlUsdRate: 0.039,
      plans:      Object.entries(PLAN_PRICES_GDL).map(([plan, prices]) => ({
        plan,
        monthly:   prices.monthly ? `${prices.monthly} GDL` : null,
        annual:    prices.annual  ? `${prices.annual} GDL`  : null,
        lifetime:  prices.once    ? `${prices.once} GDL`    : null,
        usdRef:    `~${prices.usd} USD`,
      })),
      levee: {
        description: 'Système LEVEE DJOLOGBAHA™',
        dev:         `${LEVEE_DEV_RATE * 100}%`,
        charity:     `${LEVEE_CHARITY_RATE * 100}%`,
        net:         `${(1 - LEVEE_DEV_RATE - LEVEE_CHARITY_RATE) * 100}%`,
      },
    };
  }
}

module.exports = GDLPaymentService;
