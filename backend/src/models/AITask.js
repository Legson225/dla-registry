// src/models/AITask.js
// DLA Registry — Tâches autonomes planifiées des agents IA
module.exports = (sequelize, DataTypes) => {
  const AITask = sequelize.define('AITask', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    name:        { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT,   allowNull: true },
    agentType:   { type: DataTypes.STRING, allowNull: false },

    // ── Planification ─────────────────────────────────────
    taskType: {
      type: DataTypes.ENUM('SCHEDULED','TRIGGERED','RECURRING','ONE_TIME'),
      defaultValue: 'RECURRING',
    },
    cronExpression: { type: DataTypes.STRING, allowNull: true, comment: 'ex: 0 9 * * 1' },
    nextRunAt:      { type: DataTypes.DATE,   allowNull: true },
    lastRunAt:      { type: DataTypes.DATE,   allowNull: true },
    runCount:       { type: DataTypes.INTEGER, defaultValue: 0 },

    // ── Statut ────────────────────────────────────────────
    status: {
      type: DataTypes.ENUM('ACTIVE','PAUSED','COMPLETED','FAILED','DISABLED'),
      defaultValue: 'ACTIVE',
    },
    isEnabled: { type: DataTypes.BOOLEAN, defaultValue: true },

    // ── Données ───────────────────────────────────────────
    config:      { type: DataTypes.JSONB, defaultValue: {} },
    lastResult:  { type: DataTypes.JSONB, defaultValue: {} },
    errorCount:  { type: DataTypes.INTEGER, defaultValue: 0 },
    lastError:   { type: DataTypes.TEXT, allowNull: true },

    // ── Priorité ──────────────────────────────────────────
    priority: {
      type: DataTypes.ENUM('LOW','MEDIUM','HIGH','CRITICAL'),
      defaultValue: 'MEDIUM',
    },

  }, {
    tableName: 'ai_tasks',
    timestamps: true,
  });

  return AITask;
};
