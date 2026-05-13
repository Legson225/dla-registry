'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('licenses', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      userId: { type: Sequelize.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
      licenseKey: { type: Sequelize.STRING(64), allowNull: false, unique: true },
      productName: { type: Sequelize.STRING, allowNull: false },
      productId: { type: Sequelize.STRING, allowNull: true },
      tier: { type: Sequelize.ENUM('FREE', 'PREMIUM', 'ENTERPRISE'), defaultValue: 'FREE' },
      status: { type: Sequelize.ENUM('ACTIVE', 'INACTIVE', 'EXPIRED', 'REVOKED', 'SUSPENDED'), defaultValue: 'ACTIVE' },
      maxActivations: { type: Sequelize.INTEGER, defaultValue: 1 },
      currentActivations: { type: Sequelize.INTEGER, defaultValue: 0 },
      expiresAt: { type: Sequelize.DATE, allowNull: true },
      activatedAt: { type: Sequelize.DATE, allowNull: true },
      lastValidatedAt: { type: Sequelize.DATE, allowNull: true },
      features: { type: Sequelize.JSONB, defaultValue: [] },
      metadata: { type: Sequelize.JSONB, defaultValue: {} },
      notes: { type: Sequelize.TEXT, allowNull: true },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
      deletedAt: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.addIndex('licenses', ['licenseKey']);
    await queryInterface.addIndex('licenses', ['userId']);
    await queryInterface.addIndex('licenses', ['status']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('licenses');
  },
};
