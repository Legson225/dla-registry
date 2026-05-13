const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ChatMessage = sequelize.define('ChatMessage', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    sessionId: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM('user', 'assistant', 'system'),
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    agentType: {
      type: DataTypes.ENUM('SUPPORT', 'SALES', 'LICENSE_MANAGER', 'COMPLIANCE', 'GENERAL'),
      defaultValue: 'SUPPORT',
    },
    metadata: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },
    tokenCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
  }, {
    tableName: 'chat_messages',
    timestamps: true,
    updatedAt: false,
  });

  ChatMessage.associate = (models) => {
    ChatMessage.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  return ChatMessage;
};
