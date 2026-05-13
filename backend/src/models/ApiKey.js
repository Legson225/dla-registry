const { DataTypes } = require('sequelize');
const crypto = require('crypto');

module.exports = (sequelize) => {
  const ApiKey = sequelize.define('ApiKey', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    keyHash: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    keyPrefix: {
      type: DataTypes.STRING(8),
      allowNull: false,
    },
    scopes: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: ['validate'],
    },
    tier: {
      type: DataTypes.ENUM('FREE', 'PREMIUM', 'ENTERPRISE'),
      defaultValue: 'FREE',
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    lastUsedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    requestCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  }, {
    tableName: 'api_keys',
    timestamps: true,
  });

  ApiKey.generateKey = () => {
    const key = `dlak_${crypto.randomBytes(24).toString('hex')}`;
    const hash = crypto.createHash('sha256').update(key).digest('hex');
    const prefix = key.substring(0, 8);
    return { key, hash, prefix };
  };

  ApiKey.hashKey = (key) => {
    return crypto.createHash('sha256').update(key).digest('hex');
  };

  ApiKey.associate = (models) => {
    ApiKey.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  return ApiKey;
};
