// src/routes/sdk.routes.js — DLA Registry v2.2.9
// Route universelle pour TOUTES les apps utilisant DLA Registry
// Aucune contrainte de nom — fonctionne avec n'importe quel productCode

const express = require('express');
const router  = express.Router();
const { Op }  = require('sequelize');

// ── Middleware léger (pas de JWT requis — auth par licenseKey) ──
const rateLimit = require('express-rate-limit');
const sdkRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60,             // 60 validations/min par IP
  message: { success: false, error: 'RATE_LIMIT', message: 'Trop de requêtes. Réessayez dans 1 minute.' },
});

// ──────────────────────────────────────────────────────────────
// POST /api/v1/sdk/validate
// Corps : { licenseKey, productCode, machineId, appVersion? }
// Réponse : { valid, license, features, tier, expiresAt, message }
// ──────────────────────────────────────────────────────────────
router.post('/validate', sdkRateLimit, async (req, res) => {
  try {
    const { licenseKey, productCode, machineId, appVersion } = req.body;

    if (!licenseKey)  return res.status(400).json({ success:false, error:'MISSING_KEY',     message:'licenseKey requis' });
    if (!productCode) return res.status(400).json({ success:false, error:'MISSING_PRODUCT', message:'productCode requis' });
    if (!machineId)   return res.status(400).json({ success:false, error:'MISSING_MACHINE', message:'machineId requis' });

    const { License } = require('../models');

    // Chercher la licence (peu importe le nom de l'app, on cherche par clé + productCode)
    const license = await License.findOne({
      where: {
        licenseKey,
        productCode,
        status: { [Op.in]: ['ACTIVE'] },
      },
    });

    // ── Licence introuvable ──
    if (!license) {
      return res.status(404).json({
        success: false,
        valid:   false,
        error:   'LICENSE_NOT_FOUND',
        message: 'Licence invalide ou non associée à ce produit.',
      });
    }

    // ── Licence expirée ──
    if (license.expiresAt && new Date() > new Date(license.expiresAt)) {
      await license.update({ status: 'EXPIRED' });
      return res.status(403).json({
        success:   false,
        valid:     false,
        error:     'LICENSE_EXPIRED',
        message:   'Votre licence a expiré. Renouvelez sur : http://localhost:5173/pricing',
        expiresAt: license.expiresAt,
      });
    }

    // ── Vérifier quota d'activations ──
    const machines = license.metadata?.machines || [];
    const alreadyActivated = machines.includes(machineId);

    if (!alreadyActivated) {
      if (license.currentActivations >= license.maxActivations) {
        return res.status(403).json({
          success: false,
          valid:   false,
          error:   'MAX_ACTIVATIONS',
          message: `Quota d'activations atteint (${license.maxActivations}/${license.maxActivations}). Révoquez un appareil sur : http://localhost:5173/licenses`,
          maxActivations: license.maxActivations,
          currentActivations: license.currentActivations,
        });
      }

      // Enregistrer le nouveau machineId
      await license.update({
        currentActivations: license.currentActivations + 1,
        activatedAt:        license.activatedAt || new Date(),
        lastValidatedAt:    new Date(),
        metadata: {
          ...license.metadata,
          machines: [...machines, machineId],
          lastAppVersion: appVersion || 'unknown',
        },
      });
    } else {
      // Juste mettre à jour la date de dernière validation
      await license.update({
        lastValidatedAt: new Date(),
        metadata: { ...license.metadata, lastAppVersion: appVersion || 'unknown' },
      });
    }

    // ── Succès ──
    return res.json({
      success:  true,
      valid:    true,
      message:  'Licence valide ✅',
      license: {
        id:           license.id,
        productCode:  license.productCode,
        productName:  license.productName,
        tier:         license.tier,
        status:       license.status,
        features:     license.features || [],
        expiresAt:    license.expiresAt,
        activations: {
          current: license.currentActivations + (alreadyActivated ? 0 : 1),
          max:     license.maxActivations,
        },
      },
    });

  } catch (err) {
    console.error('[SDK /validate]', err);
    return res.status(500).json({ success:false, error:'SERVER_ERROR', message:'Erreur interne DLA Registry.' });
  }
});

// ──────────────────────────────────────────────────────────────
// POST /api/v1/sdk/deactivate
// Corps : { licenseKey, productCode, machineId }
// Usage : quand l'utilisateur désinstalle l'app
// ──────────────────────────────────────────────────────────────
router.post('/deactivate', sdkRateLimit, async (req, res) => {
  try {
    const { licenseKey, productCode, machineId } = req.body;
    if (!licenseKey || !productCode || !machineId)
      return res.status(400).json({ success:false, error:'MISSING_FIELDS' });

    const { License } = require('../models');
    const license = await License.findOne({ where: { licenseKey, productCode } });
    if (!license) return res.status(404).json({ success:false, error:'NOT_FOUND' });

    const machines = (license.metadata?.machines || []).filter(m => m !== machineId);
    await license.update({
      currentActivations: Math.max(0, license.currentActivations - 1),
      metadata: { ...license.metadata, machines },
    });

    return res.json({ success:true, message:'Appareil désactivé avec succès.' });
  } catch (err) {
    return res.status(500).json({ success:false, error:'SERVER_ERROR' });
  }
});

// ──────────────────────────────────────────────────────────────
// GET /api/v1/sdk/products
// Liste tous les productCodes enregistrés (pour référence)
// ──────────────────────────────────────────────────────────────
router.get('/products', async (req, res) => {
  try {
    const { License, sequelize } = require('../models');
    const products = await License.findAll({
      attributes: [
        'productCode', 'productName', 'developerName',
        [sequelize.fn('COUNT', sequelize.col('id')), 'licenseCount'],
      ],
      where: { productCode: { [Op.ne]: null } },
      group: ['productCode', 'productName', 'developerName'],
      raw: true,
    });
    return res.json({ success:true, data: { products } });
  } catch (err) {
    return res.status(500).json({ success:false, error:'SERVER_ERROR' });
  }
});

module.exports = router;
