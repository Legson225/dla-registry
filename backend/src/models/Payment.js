// ─── DLA REGISTRY v2.2.9 — Payment Model (migré GDL) ────────────────────────
// Migration : Stripe (stripePaymentIntentId, stripeSessionId, stripeCustomerId)
//             → GDL BNB Smart Chain (txHash, reference, verifiedOnChain)

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Payment = sequelize.define('Payment', {
    id: {
      type:         DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey:   true,
    },
    userId: {
      type:      DataTypes.UUID,
      allowNull: false,
    },

    // ── Référence unique DLA ────────────────────────────────────────────────
    // Format : DLA-{userId}-{PLAN}-{timestamp}
    reference: {
      type:      DataTypes.STRING(100),
      allowNull: true,
      unique:    true,
      comment:   'Référence unique du paiement DLA (ex: DLA-123-PREMIUM-1746789456)',
    },

    // ── Paiement GDL — BNB Smart Chain ─────────────────────────────────────
    txHash: {
      type:      DataTypes.STRING(66),  // 0x + 64 hex chars
      allowNull: true,
      unique:    true,
      comment:   'Hash de la transaction BEP-20 sur BSC',
    },
    verifiedOnChain: {
      type:         DataTypes.BOOLEAN,
      defaultValue: false,
      comment:      'true = transaction vérifiée on-chain via BscScan API',
    },
    senderAddress: {
      type:      DataTypes.STRING(42),  // Adresse Ethereum/BSC : 0x + 40 hex
      allowNull: true,
      comment:   'Adresse wallet de l\'expéditeur GDL',
    },
    blockNumber: {
      type:      DataTypes.BIGINT,
      allowNull: true,
      comment:   'Numéro de bloc BSC de la transaction',
    },
    chainId: {
      type:         DataTypes.INTEGER,
      defaultValue: 56,
      comment:      '56 = BSC Mainnet, 97 = BSC Testnet',
    },

    // ── Montant ─────────────────────────────────────────────────────────────
    amount: {
      type:      DataTypes.DECIMAL(18, 8),  // Précision GDL (18 décimales BEP-20)
      allowNull: false,
      comment:   'Montant en GDL',
    },
    currency: {
      type:         DataTypes.STRING(10),
      defaultValue: 'GDL',
      comment:      'Toujours GDL — Stripe et KkiaPay supprimés',
    },

    // ── Statut ──────────────────────────────────────────────────────────────
    status: {
      type: DataTypes.ENUM(
        'PENDING',    // Initié — en attente de l'envoi GDL par l'utilisateur
        'COMPLETED',  // TX confirmée on-chain
        'FAILED',     // TX invalide ou montant incorrect
        'REFUNDED',   // Remboursement manuel en GDL
        'CANCELLED',  // Annulé avant paiement
        'EXPIRED',    // Délai de paiement dépassé (24h)
      ),
      defaultValue: 'PENDING',
    },

    // ── Méthode de paiement ─────────────────────────────────────────────────
    paymentMethod: {
      type:         DataTypes.ENUM('GDL'),
      defaultValue: 'GDL',
      comment:      'Uniquement GDL — Stripe et KkiaPay supprimés en v2.2.9',
    },

    // ── Plan & période ──────────────────────────────────────────────────────
    tier: {
      type:      DataTypes.ENUM('FREE', 'PREMIUM', 'ENTERPRISE', 'LIFETIME'),
      allowNull: false,
    },
    billingPeriod: {
      type:      DataTypes.ENUM('monthly', 'annual', 'once'),
      allowNull: true,
      comment:   'monthly | annual | once (LIFETIME)',
    },

    // ── Description & métadonnées ───────────────────────────────────────────
    description: {
      type:      DataTypes.TEXT,
      allowNull: true,
    },
    metadata: {
      type:         DataTypes.JSONB,
      defaultValue: {},
      comment:      'Infos GDL : wallet, contract, levee, chainId, etc.',
    },
    paidAt: {
      type:      DataTypes.DATE,
      allowNull: true,
    },

    // ── LEVEE DJOLOGBAHA™ ───────────────────────────────────────────────────
    leveeDevAmount: {
      type:         DataTypes.DECIMAL(18, 8),
      defaultValue: 0,
      comment:      '2% automatiquement distribués au développement',
    },
    leveeCharityAmount: {
      type:         DataTypes.DECIMAL(18, 8),
      defaultValue: 0,
      comment:      '1% automatiquement distribués à la charité',
    },

  }, {
    tableName:  'payments',
    timestamps: true,
    indexes: [
      { fields: ['userId'] },
      { fields: ['reference'],      unique: true, where: { reference: { [require('sequelize').Op.ne]: null } } },
      { fields: ['txHash'],         unique: true, where: { txHash:    { [require('sequelize').Op.ne]: null } } },
      { fields: ['status'] },
      { fields: ['tier'] },
      { fields: ['createdAt'] },
    ],
  });

  Payment.associate = (models) => {
    Payment.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  return Payment;
};
