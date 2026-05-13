'use strict';
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('decisions', {
      id:                 { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      agent_type:         { type: Sequelize.ENUM('DIRECTOR','CTO','CFO','CSO','CMO','SECURITY','LEGAL','DEVOPS','SYSTEM'), allowNull: false },
      agent_name:         { type: Sequelize.STRING, allowNull: false },
      category:           { type: Sequelize.ENUM('PRICING','USER_ACTION','LICENSE','SECURITY','MARKETING','FINANCE','TECHNICAL','LEGAL','STRATEGIC','OPERATIONAL'), allowNull: false },
      title:              { type: Sequelize.STRING, allowNull: false },
      description:        { type: Sequelize.TEXT, allowNull: false },
      reasoning:          { type: Sequelize.TEXT },
      priority:           { type: Sequelize.ENUM('LOW','MEDIUM','HIGH','CRITICAL'), defaultValue: 'MEDIUM' },
      impact:             { type: Sequelize.ENUM('MINIMAL','MODERATE','SIGNIFICANT','MAJOR'), defaultValue: 'MODERATE' },
      requires_approval:  { type: Sequelize.BOOLEAN, defaultValue: false },
      status:             { type: Sequelize.ENUM('PENDING','APPROVED','REJECTED','EXECUTING','COMPLETED','FAILED','AUTO'), defaultValue: 'PENDING' },
      payload:            { type: Sequelize.JSONB, defaultValue: {} },
      result:             { type: Sequelize.JSONB, defaultValue: {} },
      approved_by:        { type: Sequelize.UUID },
      approved_at:        { type: Sequelize.DATE },
      admin_comment:      { type: Sequelize.TEXT },
      executed_at:        { type: Sequelize.DATE },
      scheduled_for:      { type: Sequelize.DATE },
      escalated_at:       { type: Sequelize.DATE },
      escalation_reason:  { type: Sequelize.STRING },
      notified_admin:     { type: Sequelize.BOOLEAN, defaultValue: false },
      affected_user_id:   { type: Sequelize.UUID },
      related_decision_id:{ type: Sequelize.UUID },
      tags:               { type: Sequelize.ARRAY(Sequelize.STRING), defaultValue: [] },
      deleted_at:         { type: Sequelize.DATE },
      created_at:         { type: Sequelize.DATE, defaultValue: Sequelize.NOW },
      updated_at:         { type: Sequelize.DATE, defaultValue: Sequelize.NOW }
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable('decisions');
  }
};