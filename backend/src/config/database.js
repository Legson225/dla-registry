require('dotenv').config();
const { Pool } = require('pg');
const sequelize = require('./sequelize');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'dla_registry',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
  console.error('[Database] Unexpected error:', err);
});

const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('[Database] Connection established successfully.');
  } catch (error) {
    console.error('[Database] Unable to connect:', error.message);
  }
};

module.exports = {
  query: (text, params) => pool.query(text, params),
  getClient: () => pool.connect(),
  pool,
  sequelize,
  testConnection,
  connectDatabase: testConnection
};
