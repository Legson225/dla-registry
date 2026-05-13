// ─── DLA REGISTRY v2.2.9 — Subscription Model (migré GDL) ───────────────────
// Migration : stripeSubscriptionId, stripePriceId, stripeCustomerId → GDL

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Subscription = sequelize.define('Subscription', {
    id: {
      type:         DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey:   true,
    },
    userId: {
      type:      DataTypes.UUID,
      allowNull: false,
    },

    // ── Paiement GDL ────────────────────────────────────────────────────────
    gdlTxHash: {
      type:      DataTypes.STRING(66),
      allowNull: true,
      comment:   'TX Hash BSC du dernier paiement GDL',
    },
    gdlSenderAddress: {
      type:      DataTypes.STRING(42),
      allowNull: true,
      comment:   'Adresse wallet GDL de l\'abonné',
    },
    amountGDL: {
      type:      DataTypes.DECIMAL(18, 8),
      allowNull: true,
      comment:   'Montant payé en GDL pour cette période',
    },

    // ── Plan & période ───────────────────────────────────────────────────────
    tier: {
      type:      DataTypes.ENUM('FREE', 'PREMIUM', 'ENTERPRISE', 'LIFETIME'),
      allowNull: false,
    },
    billingPeriod: {
      type:         DataTypes.ENUM('monthly', 'annual', 'once'),
      defaultValue: 'monthly',
      comment:      'monthly | annual | once (LIFETIME — pas de renouvellement)',
    },

    // ── Statut ───────────────────────────────────────────────────────────────
    status: {
      type: DataTypes.ENUM(
        'ACTIVE',      // Abonnement actif
        'CANCELLED',   // Annulé — se termine à currentPeriodEnd
        'EXPIRED',     // Période terminée, non renouvelé
        'PAST_DUE',    // Paiement GDL en retard
        'INCOMPLETE',  // Paiement initié mais non confirmé on-chain
      ),
      defaultValue: 'ACTIVE',
    },

    // ── Période ─────────────────────────────────────────────────────────────
    currentPeriodStart: {
      type:      DataTypes.DATE,
      allowNull: true,
    },
    currentPeriodEnd: {
      type:      DataTypes.DATE,
      allowNull: true,
      comment:   'null pour LIFETIME (pas d\'expiration)',
    },
    cancelAtPeriodEnd: {
      type:         DataTypes.BOOLEAN,
      defaultValue: false,
      comment:      'true = ne pas renouveler à la fin de la période',
    },

    // ── Renouvellement ───────────────────────────────────────────────────────
    autoRenew: {
      type:         DataTypes.BOOLEAN,
      defaultValue: false,
      comment:      'Les renouvellements GDL sont manuels (l\'utilisateur envoie les GDL)',
    },
    renewalReminderSentAt: {
      type:      DataTypes.DATE,
      allowNull: true,
      comment:   'Date d\'envoi du rappel de renouvellement par email',
    },

    // ── Métadonnées ──────────────────────────────────────────────────────────
    metadata: {
      type:         DataTypes.JSONB,
      defaultValue: {},
      comment:      'Infos GDL : chainId, blockNumber, levee, etc.',
    },

  }, {
    tableName:  'subscriptions',
    timestamps: true,
    indexes: [
      { fields: ['userId'] },
      { fields: ['status'] },
      { fields: ['tier'] },
      { fields: ['currentPeriodEnd'] },
      { fields: ['gdlTxHash'], where: { gdlTxHash: { [require('sequelize').Op.ne]: null } } },
    ],
  });

  Subscription.associate = (models) => {
    Subscription.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  return Subscription;
};
