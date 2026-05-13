const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128).required(),
  firstName: Joi.string().min(2).max(50).required(),
  lastName: Joi.string().min(2).max(50).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const refreshTokenSchema = Joi.object({
  refreshToken: Joi.string().required(),
});

const createLicenseSchema = Joi.object({
  productName: Joi.string().min(2).max(100).required(),
  productId: Joi.string().max(100).optional(),
  tier: Joi.string().valid('FREE', 'PREMIUM', 'ENTERPRISE').default('FREE'),
  maxActivations: Joi.number().integer().min(1).max(1000).default(1),
  expiresAt: Joi.date().greater('now').optional(),
  features: Joi.array().items(Joi.string()).default([]),
  metadata: Joi.object().default({}),
  notes: Joi.string().max(500).optional(),
});

const updateLicenseSchema = Joi.object({
  status: Joi.string().valid('ACTIVE', 'INACTIVE', 'SUSPENDED').optional(),
  maxActivations: Joi.number().integer().min(1).max(1000).optional(),
  expiresAt: Joi.date().optional(),
  features: Joi.array().items(Joi.string()).optional(),
  metadata: Joi.object().optional(),
  notes: Joi.string().max(500).optional(),
});

const validateLicenseSchema = Joi.object({
  licenseKey: Joi.string().required(),
  appId: Joi.string().max(100).optional(),
  metadata: Joi.object().optional(),
});

const createApiKeySchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  scopes: Joi.array().items(Joi.string().valid('validate', 'read', 'write')).default(['validate']),
  expiresAt: Joi.date().greater('now').optional(),
});

const checkoutSchema = Joi.object({
  tier: Joi.string().valid('PREMIUM', 'ENTERPRISE').required(),
  billingPeriod: Joi.string().valid('monthly', 'annual').default('monthly'),
  successUrl: Joi.string().uri().optional(),
  cancelUrl: Joi.string().uri().optional(),
});

const chatMessageSchema = Joi.object({
  message: Joi.string().min(1).max(4000).required(),
  sessionId: Joi.string().optional(),
  agentType: Joi.string().valid('SUPPORT', 'SALES', 'LICENSE_MANAGER', 'COMPLIANCE', 'GENERAL').default('SUPPORT'),
});

const validate = (schema) => (data) => {
  const { error, value } = schema.validate(data, { abortEarly: false, stripUnknown: true });
  if (error) {
    const details = error.details.map(d => ({ field: d.path.join('.'), message: d.message }));
    return { error: details, value: null };
  }
  return { error: null, value };
};

module.exports = {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  createLicenseSchema,
  updateLicenseSchema,
  validateLicenseSchema,
  createApiKeySchema,
  checkoutSchema,
  chatMessageSchema,
  validate,
};
