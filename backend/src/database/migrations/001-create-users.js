'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      email: { type: Sequelize.STRING, allowNull: false, unique: true },
      password: { type: Sequelize.STRING, allowNull: false },
      firstName: { type: Sequelize.STRING, allowNull: false },
      lastName: { type: Sequelize.STRING, allowNull: false },
      role: { type: Sequelize.ENUM('USER', 'DEVELOPER', 'ADMIN', 'SUPER_ADMIN'), defaultValue: 'USER' },
      tier: { type: Sequelize.ENUM('FREE', 'PREMIUM', 'ENTERPRISE'), defaultValue: 'FREE' },
      isActive: { type: Sequelize.BOOLEAN, defaultValue: true },
      isEmailVerified: { type: Sequelize.BOOLEAN, defaultValue: false },
      emailVerificationToken: { type: Sequelize.STRING, allowNull: true },
      passwordResetToken: { type: Sequelize.STRING, allowNull: true },
      passwordResetExpires: { type: Sequelize.DATE, allowNull: true },
      refreshToken: { type: Sequelize.TEXT, allowNull: true },
      lastLoginAt: { type: Sequelize.DATE, allowNull: true },
      metadata: { type: Sequelize.JSONB, defaultValue: {} },
      createdAt: { type: Sequelize.DATE, allowNull: false },
      updatedAt: { type: Sequelize.DATE, allowNull: false },
      deletedAt: { type: Sequelize.DATE, allowNull: true },
    });

    await queryInterface.addIndex('users', ['email']);
    await queryInterface.addIndex('users', ['role']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users');
  },
};
