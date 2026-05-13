// src/models/License.js — DLA Registry v2.2.9
// Modèle enrichi : productCode + developerId + webhookUrl
// Supporte toutes les apps DJOLOGBAHA™ quel que soit leur nom

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const License = sequelize.define('License', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    licenseKey: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },

    // ── Identification produit ─────────────────────────────────
    productName: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Nom lisible du produit (ex: DJOLOGBAHA v2.2.9, CryptoVault Pro...)',
    },
    productId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    productCode: {
      type: DataTypes.STRING(64),
      allowNull: true,
      comment: 'Code unique du produit (ex: DJOLOGBAHA_MINING, CRYPTOVAULT_PRO, MONAPP_XYZ)',
      // Exemples :
      // DJOLOGBAHA_MINING   → DJOLOGBAHA v2.2.9 (Minage & Récupération Crypto)
      // DJOLOGBAHA_WALLET   → Future app portefeuille
      // DJOLOGBAHA_TRADER   → Future app trading IA
      // CRYPTOVAULT_PRO     → App tierce avec un autre nom
      // MONAPP_QUELCONQUE   → Peu importe le nom de l'app
    },
    developerName: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 'DJOLOGBAHA™',
      comment: 'Nom de l\'éditeur/développeur du produit',
    },
    developerEmail: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Email de l\'éditeur pour les notifications',
    },
    webhookUrl: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'URL de webhook de l\'app pour recevoir les notifications DLA (activation, révocation, expiration)',
    },

    // ── Plan & statut ─────────────────────────────────────────
    tier: {
      type: DataTypes.ENUM('FREE', 'PREMIUM', 'ENTERPRISE', 'LIFETIME'),
      defaultValue: 'FREE',
    },
    status: {
      type: DataTypes.ENUM('ACTIVE', 'INACTIVE', 'EXPIRED', 'REVOKED', 'SUSPENDED'),
      defaultValue: 'ACTIVE',
    },
    maxActivations: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },
    currentActivations: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    activatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    lastValidatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    // ── Données supplémentaires ────────────────────────────────
    features: {
      type: DataTypes.JSONB,
      defaultValue: [],
      comment: 'Liste des fonctionnalités débloquées par cette licence',
    },
    metadata: {
      type: DataTypes.JSONB,
      defaultValue: {},
      comment: 'Données custom (machineIds activés, version app, etc.)',
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  }, {
    tableName: 'licenses',
    timestamps: true,
    paranoid: true,
    indexes: [
      { fields: ['productCode'] },
      { fields: ['userId'] },
      { fields: ['licenseKey'] },
      { fields: ['status'] },
    ],
  });

  License.associate = (models) => {
    License.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
    License.hasMany(models.Validation, { foreignKey: 'licenseId', as: 'validations' });
  };

  return License;
};
