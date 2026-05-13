// ─── DLA REGISTRY v2.2.9 — User Model (migré GDL) ───────────────────────────
// Migration : stripeCustomerId supprimé → gdlWalletAddress ajouté

const { DataTypes } = require('sequelize');
const bcrypt        = require('bcryptjs');
const { config }    = require('../config');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type:         DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey:   true,
    },
    email: {
      type:      DataTypes.STRING,
      allowNull: false,
      unique:    true,
      validate:  { isEmail: true },
    },
    password: {
      type:      DataTypes.STRING,
      allowNull: false,
    },
    firstName: {
      type:      DataTypes.STRING,
      allowNull: false,
    },
    lastName: {
      type:      DataTypes.STRING,
      allowNull: false,
    },

    // ── Rôle & plan ─────────────────────────────────────────────────────────
    role: {
      type:         DataTypes.ENUM('USER', 'DEVELOPER', 'ADMIN', 'SUPER_ADMIN'),
      defaultValue: 'USER',
    },
    tier: {
      type:         DataTypes.ENUM('FREE', 'PREMIUM', 'ENTERPRISE', 'LIFETIME'),
      defaultValue: 'FREE',
    },

    // ── GDL Wallet (remplace stripeCustomerId) ───────────────────────────────
    gdlWalletAddress: {
      type:      DataTypes.STRING(42),
      allowNull: true,
      comment:   'Adresse wallet GDL BEP-20 de l\'utilisateur (0x...)',
      validate: {
        is: {
          args: /^(0x[a-fA-F0-9]{40})?$/,
          msg:  'Adresse wallet invalide (format BEP-20 : 0x suivi de 40 hex)',
        },
      },
    },
    gdlTotalPaid: {
      type:         DataTypes.DECIMAL(18, 8),
      defaultValue: 0,
      comment:      'Total cumulé payé en GDL depuis l\'inscription',
    },
    lifetimeActivatedAt: {
      type:      DataTypes.DATE,
      allowNull: true,
      comment:   'Date d\'activation du plan LIFETIME',
    },

    // ── Statut compte ────────────────────────────────────────────────────────
    isActive: {
      type:         DataTypes.BOOLEAN,
      defaultValue: true,
    },
    isEmailVerified: {
      type:         DataTypes.BOOLEAN,
      defaultValue: false,
    },

    // ── Tokens sécurité ──────────────────────────────────────────────────────
    emailVerificationToken: {
      type:      DataTypes.STRING,
      allowNull: true,
    },
    passwordResetToken: {
      type:      DataTypes.STRING,
      allowNull: true,
    },
    passwordResetExpires: {
      type:      DataTypes.DATE,
      allowNull: true,
    },
    refreshToken: {
      type:      DataTypes.TEXT,
      allowNull: true,
    },

    // ── Tracking ─────────────────────────────────────────────────────────────
    lastLoginAt: {
      type:      DataTypes.DATE,
      allowNull: true,
    },
    metadata: {
      type:         DataTypes.JSONB,
      defaultValue: {},
      comment:      'Données custom (préférences, infos supplémentaires, etc.)',
    },

  }, {
    tableName:  'users',
    timestamps: true,
    paranoid:   true,  // Soft delete
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          user.password = await bcrypt.hash(user.password, 12);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('password') && user.password) {
          const rounds = config?.security?.bcryptRounds ?? 12;
          user.password = await bcrypt.hash(user.password, rounds);
        }
      },
    },
  });

  // ── Méthodes d'instance ──────────────────────────────────────────────────────
  User.prototype.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
  };

  // Sérialisation sécurisée — ne jamais exposer les champs sensibles
  User.prototype.toJSON = function() {
    const values = { ...this.get() };
    delete values.password;
    delete values.refreshToken;
    delete values.emailVerificationToken;
    delete values.passwordResetToken;
    return values;
  };

  // ── Associations ─────────────────────────────────────────────────────────────
  User.associate = (models) => {
    User.hasMany(models.License,     { foreignKey: 'userId', as: 'licenses'     });
    User.hasMany(models.Payment,     { foreignKey: 'userId', as: 'payments'     });
    User.hasMany(models.ApiKey,      { foreignKey: 'userId', as: 'apiKeys'      });
    User.hasMany(models.Subscription,{ foreignKey: 'userId', as: 'subscriptions'});
    User.hasMany(models.ChatMessage, { foreignKey: 'userId', as: 'chatMessages' });
    User.hasMany(models.AuditLog,    { foreignKey: 'userId', as: 'auditLogs'    });
  };

  return User;
};
