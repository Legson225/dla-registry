const { getRedisClient, isRedisAvailable } = require('../config/redis');
const logger = require('./logger');

const get = async (key) => {
  if (!isRedisAvailable()) return null;
  try {
    const value = await getRedisClient().get(key);
    return value ? JSON.parse(value) : null;
  } catch (err) {
    logger.warn('Cache get error:', err.message);
    return null;
  }
};

const set = async (key, value, ttl = 300) => {
  if (!isRedisAvailable()) return false;
  try {
    await getRedisClient().set(key, JSON.stringify(value), 'EX', ttl);
    return true;
  } catch (err) {
    logger.warn('Cache set error:', err.message);
    return false;
  }
};

const del = async (key) => {
  if (!isRedisAvailable()) return false;
  try {
    await getRedisClient().del(key);
    return true;
  } catch (err) {
    logger.warn('Cache del error:', err.message);
    return false;
  }
};

const flush = async (pattern) => {
  if (!isRedisAvailable()) return false;
  try {
    const keys = await getRedisClient().keys(pattern);
    if (keys.length > 0) {
      await getRedisClient().del(...keys);
    }
    return true;
  } catch (err) {
    logger.warn('Cache flush error:', err.message);
    return false;
  }
};

const getOrSet = async (key, fetchFn, ttl = 300) => {
  const cached = await get(key);
  if (cached !== null) return cached;
  const fresh = await fetchFn();
  await set(key, fresh, ttl);
  return fresh;
};

module.exports = { get, set, del, flush, getOrSet };
