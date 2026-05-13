const morgan = require('morgan');
const logger = require('../utils/logger');
const { config } = require('../config');

const stream = {
  write: (message) => logger.http(message.trim()),
};

const chooseLogger = () => {
  if (config.env === 'test') return (req, res, next) => next();
  const format = config.env === 'production'
    ? 'combined'
    : ':method :url :status :res[content-length] - :response-time ms';
  return morgan(format, { stream });
};

module.exports = { chooseLogger };
