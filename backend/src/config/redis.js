const Redis = require('ioredis');
const { config } = require('./index');
const logger = require('../utils/logger');

let redisClient = null;
let isConnected = false;

const createRedisClient = () => {
  const client = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password || undefined,
    db: config.redis.db,
    retryStrategy(times) {
      if (times > 10) {
        logger.warn('Redis: max retry attempts reached, running without cache');
        return null;
      }
      return Math.min(times * 200, 3000);
    },
    reconnectOnError(err) {
      return err.message.includes('READONLY');
    },
    lazyConnect: true,
  });

  client.on('connect', () => {
    isConnected = true;
    logger.info('✅ Redis connected');
  });

  client.on('error', (err) => {
    isConnected = false;
    logger.warn('Redis connection error:', err.message);
  });

  client.on('close', () => {
    isConnected = false;
  });

  return client;
};

const getRedisClient = () => {
  if (!redisClient) {
    redisClient = createRedisClient();
  }
  return redisClient;
};

const connectRedis = async () => {
  try {
    const client = getRedisClient();
    await client.connect();
    return client;
  } catch (error) {
    logger.warn('Redis not available, running without cache');
    return null;
  }
};

const isRedisAvailable = () => isConnected;

module.exports = { getRedisClient, connectRedis, isRedisAvailable };
