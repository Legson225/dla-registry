'use strict';

const express              = require('express');
const router               = express.Router();
const { Op }               = require('sequelize');
const { License, User }    = require('../models');
const { authenticate }     = require('../middleware/auth.middleware');

/* ================================================================
   Helpers
================================================================ */
function canAccess(userId, userEmail, userRole, licenses) {
  if (['ADMIN', 'SUPER_ADMIN'].includes(userRole)) return true;
  return licenses.some(
    l => String(l.userId) === String(userId) ||
         l.developerEmail === userEmail
  );
}

function buildStats(licenses) {
  return {
    total:     licenses.length,
    active:    licenses.filter(l => l.status === 'ACTIVE').length,
    expired:   licenses.filter(l => l.status === 'EXPIRED').length,
    revoked:   licenses.filter(l => l.status === 'REVOKED').length,
    suspended: licenses.filter(l => l.status === 'SUSPENDED').length,
    inactive:  licenses.filter(l => l.status === 'INACTIVE').length,
    byTier: {
      FREE:       licenses.filter(l => l.tier === 'FREE').length,
      PREMIUM:    licenses.filter(l => l.tier === 'PREMIUM').length,
      ENTERPRISE: licenses.filter(l => l.tier === 'ENTERPRISE').length,
      LIFETIME:   licenses.filter(l => l.tier === 'LIFETIME').length,
    },
  };
}

function formatLicense(l) {
  return {
    id:                 l.id,
    licenseKey:         l.licenseKey,
    tier:               l.tier,
    status:             l.status,
    maxActivations:     l.maxActivations,
    currentActivations: l.currentActivations,
    expiresAt:          l.expiresAt,
    createdAt:          l.createdAt,
    user: l.user ? {
      id:    l.user.id,
      email: l.user.email,
      name:  `${l.user.firstName} ${l.user.lastName}`,
    } : null,
  };
}

/* ================================================================
   GET /api/v1/apps
   Liste toutes les apps groupées par productCode
================================================================ */
router.get('/', authenticate, async (req, res) => {
  const userId    = req.userId || req.user?.id;
  const userEmail = req.user?.email;
  const userRole  = req.user?.role;
  const user      = req.user || {};

  try {
    const where = ['ADMIN', 'SUPER_ADMIN'].includes(userRole)
      ? {}
      : { [Op.or]: [{ userId }, { developerEmail: userEmail }] };

    const licenses = await License.findAll({
      where,
      include: [{ model: User, as: 'user', attributes: ['id', 'email', 'firstName', 'lastName'] }],
      order: [['createdAt', 'DESC']],
    });

    const appsMap = {};
    for (const l of licenses) {
      const code = l.productCode || '__SANS_CODE__';
      if (!appsMap[code]) {
        appsMap[code] = {
          productCode:    l.productCode || null,
          productName:    l.productName,
          developerName:  l.developerName  || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
          developerEmail: l.developerEmail || userEmail,
          webhookUrl:     l.webhookUrl     || null,
          firstCreatedAt: l.createdAt,
          stats:          { total: 0, active: 0, expired: 0, revoked: 0 },
          ids:            [],
        };
      }
      const app = appsMap[code];
      app.stats.total++;
      if (l.status === 'ACTIVE')  app.stats.active++;
      if (l.status === 'EXPIRED') app.stats.expired++;
      if (l.status === 'REVOKED') app.stats.revoked++;
      app.ids.push(formatLicense(l));
    }

    const apps = Object.values(appsMap)
      .sort((a, b) => new Date(b.firstCreatedAt) - new Date(a.firstCreatedAt));

    return res.json({ success: true, data: apps });

  } catch (err) {
    console.error('[GET /api/v1/apps]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur.', error: err.message });
  }
});

/* ================================================================
   GET /api/v1/apps/:productCode
   Détail complet d'une application (stats + licences + IDs)
================================================================ */
router.get('/:productCode', authenticate, async (req, res) => {
  const { productCode } = req.params;
  const userId    = req.userId || req.user?.id;
  const userEmail = req.user?.email;
  const userRole  = req.user?.role;
  const user      = req.user || {};

  try {
    const licenses = await License.findAll({
      where: { productCode },
      include: [{ model: User, as: 'user', attributes: ['id', 'email', 'firstName', 'lastName'] }],
      order: [['createdAt', 'DESC']],
    });

    if (!licenses.length) {
      return res.status(404).json({ success: false, message: 'Application introuvable.' });
    }

    if (!canAccess(userId, userEmail, userRole, licenses)) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }

    const first = licenses[0];
    const product = {
      productCode:    first.productCode,
      productName:    first.productName,
      developerName:  first.developerName  || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
      developerEmail: first.developerEmail || userEmail,
      webhookUrl:     first.webhookUrl     || null,
    };

    return res.json({
      success: true,
      data: { product, stats: buildStats(licenses), licenses: licenses.map(formatLicense) },
    });

  } catch (err) {
    console.error('[GET /api/v1/apps/:productCode]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur.', error: err.message });
  }
});

/* ================================================================
   PATCH /api/v1/apps/:productCode/webhook
================================================================ */
router.patch('/:productCode/webhook', authenticate, async (req, res) => {
  const { productCode } = req.params;
  const { webhookUrl }  = req.body;
  const userId    = req.userId || req.user?.id;
  const userEmail = req.user?.email;
  const userRole  = req.user?.role;

  try {
    const licenses = await License.findAll({ where: { productCode } });

    if (!licenses.length) {
      return res.status(404).json({ success: false, message: 'Application introuvable.' });
    }

    if (!canAccess(userId, userEmail, userRole, licenses)) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }

    await License.update({ webhookUrl }, { where: { productCode } });
    return res.json({ success: true, message: 'Webhook mis à jour.' });

  } catch (err) {
    console.error('[PATCH /api/v1/apps/:productCode/webhook]', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur.', error: err.message });
  }
});

module.exports = router;
