// src/models/Decision.js
// DLA Registry — Toutes les décisions prises par les Agents IA
module.exports = (sequelize, DataTypes) => {
  const Decision = sequelize.define('Decision', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },

    // ── Qui a décidé ──────────────────────────────────────
    agentType: {
      type: DataTypes.ENUM('DIRECTOR','CTO','CFO','CSO','CMO','SECURITY','LEGAL','DEVOPS','SYSTEM'),
      allowNull: false,
    },
    agentName: { type: DataTypes.STRING, allowNull: false },

    // ── Quoi ─────────────────────────────────────────────
    category: {
      type: DataTypes.ENUM(
        'PRICING',       // Modification des tarifs
        'USER_ACTION',   // Action sur un utilisateur (suspension, upgrade)
        'LICENSE',       // Gestion des licences
        'SECURITY',      // Alerte ou action sécurité
        'MARKETING',     // Campagne ou action marketing
        'FINANCE',       // Paiement, remboursement, facturation
        'TECHNICAL',     // Mise à jour technique, déploiement
        'LEGAL',         // Action légale ou conformité
        'STRATEGIC',     // Décision stratégique (partenariat, expansion)
        'OPERATIONAL'    // Opération quotidienne
      ),
      allowNull: false,
    },
    title:       { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT,   allowNull: false },
    reasoning:   { type: DataTypes.TEXT,   allowNull: true, comment: 'Raisonnement de l\'agent IA' },

    // ── Priorité & impact ─────────────────────────────────
    priority: {
      type: DataTypes.ENUM('LOW','MEDIUM','HIGH','CRITICAL'),
      defaultValue: 'MEDIUM',
    },
    impact: {
      type: DataTypes.ENUM('MINIMAL','MODERATE','SIGNIFICANT','MAJOR'),
      defaultValue: 'MODERATE',
    },
    requiresApproval: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: 'true = doit être approuvé par super admin avant exécution',
    },

    // ── Statut ────────────────────────────────────────────
    status: {
      type: DataTypes.ENUM(
        'PENDING',    // En attente d'approbation
        'APPROVED',   // Approuvé par super admin
        'REJECTED',   // Rejeté par super admin
        'EXECUTING',  // En cours d'exécution
        'COMPLETED',  // Exécuté avec succès
        'FAILED',     // Échec d'exécution
        'AUTO'        // Exécuté automatiquement (faible impact)
      ),
      defaultValue: 'PENDING',
    },

    // ── Données de la décision ────────────────────────────
    payload:    { type: DataTypes.JSONB, defaultValue: {} },
    result:     { type: DataTypes.JSONB, defaultValue: {}, comment: 'Résultat après exécution' },

    // ── Approbation super admin ───────────────────────────
    approvedBy:   { type: DataTypes.UUID,   allowNull: true },
    approvedAt:   { type: DataTypes.DATE,   allowNull: true },
    adminComment: { type: DataTypes.TEXT,   allowNull: true },

    // ── Exécution ─────────────────────────────────────────
    executedAt:   { type: DataTypes.DATE,   allowNull: true },
    scheduledFor: { type: DataTypes.DATE,   allowNull: true },

    // ── Escalade ─────────────────────────────────────────
    escalatedAt:      { type: DataTypes.DATE,    allowNull: true },
    escalationReason: { type: DataTypes.STRING,  allowNull: true },
    notifiedAdmin:    { type: DataTypes.BOOLEAN, defaultValue: false },

    // ── Contexte ─────────────────────────────────────────
    affectedUserId:    { type: DataTypes.UUID, allowNull: true },
    relatedDecisionId: { type: DataTypes.UUID, allowNull: true },
    tags:              { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },

  }, {
    tableName: 'decisions',
    timestamps: true,
    paranoid: true,
    underscored: true,  // ← camelCase JS → snake_case PostgreSQL
    indexes: [
      { fields: ['status'] },
      { fields: ['agent_type'] },
      { fields: ['priority'] },
      { fields: ['category'] },
      { fields: ['created_at'] },
    ],
  });

  Decision.associate = (models) => {
    Decision.belongsTo(models.User, { foreignKey: 'approved_by', as: 'approver' });
    Decision.belongsTo(models.User, { foreignKey: 'affected_user_id', as: 'affectedUser' });
  };

  return Decision;
};
