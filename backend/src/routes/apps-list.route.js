'use strict';

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { Op } = require('sequelize');

// GET /api/apps
// Retourne toutes les applications groupées par productCode
// Accès : DEVELOPER (ses apps) + ADMIN (toutes)
router.get('/', authenticate, async (req, res) => {
  const { user } = req;
  const { License } = req.app.get('models');

  try {
    const where = {};

    // Un développeur ne voit que ses propres apps
    if (user.role === 'DEVELOPER') {
      where.developerEmail = user.email;
    } else if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      return res.status(403).json({ success: false, message: 'Accès refusé.' });
    }

    const licenses = await License.findAll({
      where,
      attributes: [
        'productCode', 'productName', 'developerName',
        'developerEmail', 'webhookUrl', 'tier', 'status', 'id',
        'licenseKey', 'createdAt',
      ],
      order: [['createdAt', 'DESC']],
    });

    // Grouper par productCode
    const appsMap = {};
    for (const l of licenses) {
      const code = l.productCode || '__UNASSIGNED__';
      if (!appsMap[code]) {
        appsMap[code] = {
          productCode:    code,
          productName:    l.productName,
          developerName:  l.developerName,
          developerEmail: l.developerEmail,
          webhookUrl:     l.webhookUrl || null,
          stats: { total: 0, active: 0, expired: 0, revoked: 0 },
          firstCreatedAt: l.createdAt,
          ids: [],
        };
      }
      const app = appsMap[code];
      app.stats.total++;
      if (l.status === 'ACTIVE')   app.stats.active++;
      if (l.status === 'EXPIRED')  app.stats.expired++;
      if (l.status === 'REVOKED')  app.stats.revoked++;

      // Stocker les IDs importants de chaque licence
      app.ids.push({
        licenseId:   l.id,
        licenseKey:  l.licenseKey,
        tier:        l.tier,
        status:      l.status,
        createdAt:   l.createdAt,
      });
    }

    const apps = Object.values(appsMap).sort(
      (a, b) => new Date(b.firstCreatedAt) - new Date(a.firstCreatedAt)
    );

    return res.json({ success: true, data: apps });
  } catch (error) {
    console.error('[GET /api/apps]', error);
    return res.status(500).json({ success: false, message: 'Erreur serveur.' });
  }
});

module.exports = router;
