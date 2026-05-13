const jwt = require('jsonwebtoken');
const { config } = require('../config');

const generateAccessToken = (payload) => {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.accessExpires,
    issuer: 'dla-registry',
  });
};

const generateRefreshToken = (payload) => {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.refreshExpires,
    issuer: 'dla-registry',
  });
};

const verifyToken = (token) => {
  return jwt.verify(token, config.jwt.secret, { issuer: 'dla-registry' });
};

const decodeToken = (token) => {
  return jwt.decode(token);
};

const generateTokenPair = (user) => {
  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    tier: user.tier,
  };
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken({ userId: user.id }),
  };
};

module.exports = { generateAccessToken, generateRefreshToken, verifyToken, decodeToken, generateTokenPair };
