// ─── DLA REGISTRY v2.2.9 — Models Index (migré GDL) ─────────────────────────
// Aucun changement structurel — tous les modèles sont chargés ici.
// Payment, Subscription et User ont été migrés (Stripe → GDL).

const { sequelize } = require('../config/database');
const { DataTypes } = require('sequelize');

// ── Import des factories ──────────────────────────────────────────────────────
const UserFactory         = require('./User');
const LicenseFactory      = require('./License');
const PaymentFactory      = require('./Payment');
const ValidationFactory   = require('./Validation');
const ApiKeyFactory       = require('./ApiKey');
const SubscriptionFactory = require('./Subscription');
const ChatMessageFactory  = require('./ChatMessage');
const AuditLogFactory     = require('./AuditLog');
const DecisionFactory     = require('./Decision');
const AITaskFactory       = require('./AITask');

// ── Initialisation des modèles ────────────────────────────────────────────────
const User         = UserFactory(sequelize, DataTypes);
const License      = LicenseFactory(sequelize, DataTypes);
const Payment      = PaymentFactory(sequelize, DataTypes);
const Validation   = ValidationFactory(sequelize, DataTypes);
const ApiKey       = ApiKeyFactory(sequelize, DataTypes);
const Subscription = SubscriptionFactory(sequelize, DataTypes);
const ChatMessage  = ChatMessageFactory(sequelize, DataTypes);
const AuditLog     = AuditLogFactory(sequelize, DataTypes);
const Decision     = DecisionFactory(sequelize, DataTypes);
const AITask       = AITaskFactory(sequelize, DataTypes);

const models = {
  User,
  License,
  Payment,
  Validation,
  ApiKey,
  Subscription,
  ChatMessage,
  AuditLog,
  Decision,
  AITask,
};

// ── Associations ──────────────────────────────────────────────────────────────
Object.values(models).forEach((model) => {
  if (typeof model.associate === 'function') {
    model.associate(models);
  }
});

module.exports = { sequelize, ...models };
