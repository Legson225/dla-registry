const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Validation = sequelize.define('Validation', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    licenseId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    appId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    isValid: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
    },
    reason: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },
  }, {
    tableName: 'validations',
    timestamps: true,
    updatedAt: false,
  });

  Validation.associate = (models) => {
    Validation.belongsTo(models.License, { foreignKey: 'licenseId', as: 'license' });
  };

  return Validation;
};
