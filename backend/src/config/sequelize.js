const { Sequelize } = require('sequelize');

// Singleton - une seule instance partagée
let sequelizeInstance = null;

const getSequelize = () => {
  if (!sequelizeInstance) {
    sequelizeInstance = new Sequelize(
      process.env.DB_NAME || 'dla_registry',
      process.env.DB_USER || 'postgres',
      process.env.DB_PASSWORD || 'postgres',
      {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT) || 5432,
        dialect: 'postgres',
        logging: false,
        pool: { min: 2, max: 10 }
      }
    );
  }
  return sequelizeInstance;
};

module.exports = getSequelize();
