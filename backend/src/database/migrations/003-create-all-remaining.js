'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Payments
    await queryInterface.createTable('payments', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      userId: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      stripePaymentIntentId: { type: Sequelize.STRING, allowNull: true, unique: true },
      stripeSessionId: { type: Sequelize.STRING, allowNull: true },
      stripeCustomerId: { type: Sequelize.STRING, allowNull: true },
      amount: { type: Sequelize.INTEGER, allowNull: false },
      currency: { type: Sequelize.STRING(3), defaultValue: 'EUR' },
      status: { type: Sequelize.ENUM('PENDING', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED'), defaultValue: 'PENDING' },
      paymentMethod: { type: Sequelize.ENUM('STRIPE', 'PAYPAL', 'MOBILE_MONEY'), defaultValue: 'STRIPE' },
      tier: { type: Sequelize.ENUM('FREE', 'PREMIUM', 'ENTERPRISE'), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      invoiceUrl: { type: Sequelize.TEXT, allowNull: true },
      metadata: { type: Sequelize.JSONB, defaultValue: {} },
      paidAt: { type: Sequelize.DATE, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // Validations
    await queryInterface.createTable('validations', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      licenseId: { type: Sequelize.UUID, allowNull: false, references: { model: 'licenses', key: 'id' } },
      appId: { type: Sequelize.STRING, allowNull: true },
      ipAddress: { type: Sequelize.STRING, allowNull: true },
      userAgent: { type: Sequelize.TEXT, allowNull: true },
      isValid: { type: Sequelize.BOOLEAN, allowNull: false },
      reason: { type: Sequelize.STRING, allowNull: true },
      metadata: { type: Sequelize.JSONB, defaultValue: {} },
      createdAt: { type: Sequelize.DATE, allowNull: false },
    });

    // API Keys
    await queryInterface.createTable('api_keys', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      userId: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      name: { type: Sequelize.STRING, allowNull: false },
      keyHash: { type: Sequelize.STRING(64), allowNull: false, unique: true },
      keyPrefix: { type: Sequelize.STRING(8), allowNull: false },
      scopes: { type: Sequelize.ARRAY(Sequelize.STRING), defaultValue: ['validate'] },
      tier: { type: Sequelize.ENUM('FREE', 'PREMIUM', 'ENTERPRISE'), defaultValue: 'FREE' },
      isActive: { type: Sequelize.BOOLEAN, defaultValue: true },
      lastUsedAt: { type: Sequelize.DATE, allowNull: true },
      expiresAt: { type: Sequelize.DATE, allowNull: true },
      requestCount: { type: Sequelize.INTEGER, defaultValue: 0 },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // Subscriptions
    await queryInterface.createTable('subscriptions', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      userId: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      stripeSubscriptionId: { type: Sequelize.STRING, allowNull: true, unique: true },
      stripePriceId: { type: Sequelize.STRING, allowNull: true },
      stripeCustomerId: { type: Sequelize.STRING, allowNull: true },
      tier: { type: Sequelize.ENUM('FREE', 'PREMIUM', 'ENTERPRISE'), allowNull: false },
      status: { type: Sequelize.ENUM('ACTIVE', 'CANCELLED', 'PAST_DUE', 'INCOMPLETE', 'TRIALING'), defaultValue: 'ACTIVE' },
      currentPeriodStart: { type: Sequelize.DATE, allowNull: true },
      currentPeriodEnd: { type: Sequelize.DATE, allowNull: true },
      cancelAtPeriodEnd: { type: Sequelize.BOOLEAN, defaultValue: false },
      metadata: { type: Sequelize.JSONB, defaultValue: {} },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
    });

    // Chat messages
    await queryInterface.createTable('chat_messages', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      userId: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      sessionId: { type: Sequelize.STRING, allowNull: false },
      role: { type: Sequelize.ENUM('user', 'assistant', 'system'), allowNull: false },
      content: { type: Sequelize.TEXT, allowNull: false },
      agentType: { type: Sequelize.ENUM('SUPPORT', 'SALES', 'LICENSE_MANAGER', 'COMPLIANCE', 'GENERAL'), defaultValue: 'SUPPORT' },
      metadata: { type: Sequelize.JSONB, defaultValue: {} },
      tokenCount: { type: Sequelize.INTEGER, defaultValue: 0 },
      createdAt: { type: Sequelize.DATE, allowNull: false },
    });

    // Audit logs
    await queryInterface.createTable('audit_logs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      userId: { type: Sequelize.UUID, allowNull: true, references: { model: 'users', key: 'id' } },
      action: { type: Sequelize.STRING, allowNull: false },
      resource: { type: Sequelize.STRING, allowNull: false },
      resourceId: { type: Sequelize.STRING, allowNull: true },
      ipAddress: { type: Sequelize.STRING, allowNull: true },
      userAgent: { type: Sequelize.TEXT, allowNull: true },
      details: { type: Sequelize.JSONB, defaultValue: {} },
      status: { type: Sequelize.ENUM('SUCCESS', 'FAILURE', 'WARNING'), defaultValue: 'SUCCESS' },
      createdAt: { type: Sequelize.DATE, allowNull: false },
    });

    // Indexes
    await queryInterface.addIndex('validations', ['licenseId']);
    await queryInterface.addIndex('validations', ['createdAt']);
    await queryInterface.addIndex('chat_messages', ['userId', 'sessionId']);
    await queryInterface.addIndex('audit_logs', ['userId']);
    await queryInterface.addIndex('audit_logs', ['action']);
    await queryInterface.addIndex('payments', ['userId']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('audit_logs');
    await queryInterface.dropTable('chat_messages');
    await queryInterface.dropTable('subscriptions');
    await queryInterface.dropTable('api_keys');
    await queryInterface.dropTable('validations');
    await queryInterface.dropTable('payments');
  },
};
