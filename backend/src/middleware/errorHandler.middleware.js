const { AppError } = require('../utils/errors');
const logger = require('../utils/logger');
const { config } = require('../config');

// Convert non-operational errors to AppError
const errorConverter = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof AppError)) {
    // Sequelize errors
    if (err.name === 'SequelizeValidationError') {
      const messages = err.errors.map(e => e.message);
      error = new AppError(messages.join(', '), 400, 'VALIDATION_ERROR');
    } else if (err.name === 'SequelizeUniqueConstraintError') {
      const field = err.errors[0]?.path || 'field';
      error = new AppError(`${field} already exists`, 409, 'CONFLICT');
    } else if (err.name === 'SequelizeForeignKeyConstraintError') {
      error = new AppError('Referenced resource not found', 400, 'INVALID_REFERENCE');
    } else {
      error = new AppError(err.message || 'Internal server error', err.status || 500);
    }
  }

  next(error);
};

// Final error handler
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const isProduction = config.env === 'production';

  // Log errors
  if (statusCode >= 500) {
    logger.error('Server Error:', {
      message: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      userId: req.userId,
    });
  } else {
    logger.warn('Client Error:', {
      message: err.message,
      code: err.code,
      url: req.url,
      method: req.method,
    });
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: isProduction && statusCode === 500 ? 'Internal server error' : err.message,
      ...(err.details && { details: err.details }),
      ...(!isProduction && { stack: err.stack }),
    },
    timestamp: new Date().toISOString(),
    path: req.path,
  });
};

const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
    timestamp: new Date().toISOString(),
  });
};

module.exports = { errorConverter, errorHandler, notFoundHandler };
