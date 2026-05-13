'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {

    // Table agent_logs
    await queryInterface.createTable('agent_logs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      agent_type: { type: Sequelize.STRING, allowNull: false },
      action: { type: Sequelize.STRING, allowNull: false },
      level: { type: Sequelize.ENUM('info','warning','error','debug'), defaultValue: 'info' },
      message: { type: Sequelize.TEXT },
      data: { type: Sequelize.JSONB },
      duration_ms: { type: Sequelize.INTEGER },
      user_id: { type: Sequelize.UUID, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW }
    });

    // Table ai_tasks
    await queryInterface.createTable('ai_tasks', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      agent_type: { type: Sequelize.STRING, allowNull: false },
      task_type: { type: Sequelize.STRING, allowNull: false },
      status: { type: Sequelize.ENUM('pending','running','completed','failed'), defaultValue: 'pending' },
      priority: { type: Sequelize.ENUM('low','medium','high','critical'), defaultValue: 'medium' },
      input: { type: Sequelize.JSONB },
      output: { type: Sequelize.JSONB },
      error: { type: Sequelize.TEXT },
      started_at: { type: Sequelize.DATE },
      completed_at: { type: Sequelize.DATE },
      user_id: { type: Sequelize.UUID, references: { model: 'users', key: 'id' }, onDelete: 'SET NULL' },
      created_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at: { type: Sequelize.DATE, defaultValue: Sequelize.NOW }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('ai_tasks');
    await queryInterface.dropTable('agent_logs');
  }
};
