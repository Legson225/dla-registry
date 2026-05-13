const { ValidationError } = require('../utils/errors');

// Factory: validate req.body against a Joi schema
const validateBody = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    const details = error.details.map(d => ({ field: d.path.join('.'), message: d.message }));
    return next(new ValidationError('Validation failed', details));
  }
  req.body = value;
  next();
};

// Factory: validate req.query against a Joi schema
const validateQuery = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.query, { abortEarly: false, stripUnknown: true });
  if (error) {
    const details = error.details.map(d => ({ field: d.path.join('.'), message: d.message }));
    return next(new ValidationError('Query validation failed', details));
  }
  req.query = value;
  next();
};

module.exports = { validateBody, validateQuery };
