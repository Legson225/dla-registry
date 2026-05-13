const { ValidationError } = require('../utils/errors');

/**
 * Middleware pour valider les requêtes avec un schéma Joi
 */
const validateRequest = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
      convert: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/"/g, '')
      }));

      return next(new ValidationError('Validation failed', errors));
    }

    // Remplacer avec les valeurs validées
    req[property] = value;
    next();
  };
};

/**
 * Valider le body de la requête
 */
const validateBody = (schema) => {
  return validateRequest(schema, 'body');
};

/**
 * Valider les query params
 */
const validateQuery = (schema) => {
  return validateRequest(schema, 'query');
};

/**
 * Valider les params d'URL
 */
const validateParams = (schema) => {
  return validateRequest(schema, 'params');
};

/**
 * Middleware de validation personnalisée
 */
const customValidation = (validationFn) => {
  return async (req, res, next) => {
    try {
      await validationFn(req);
      next();
    } catch (error) {
      if (error.isValidationError) {
        return next(new ValidationError(error.message, error.errors));
      }
      next(error);
    }
  };
};

module.exports = {
  validateRequest,
  validateBody,
  validateQuery,
  validateParams,
  customValidation
};