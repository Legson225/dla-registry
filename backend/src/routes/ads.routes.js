// src/routes/ads.routes.js
// DLA Registry — Routes Annonces & Vidéos Publicitaires
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const logger = require('../utils/logger');

// ── Stockage fichiers vidéo ───────────────────────────────────────────────────
const uploadDir = path.join(__dirname, '../../uploads/ads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB
  fileFilter: (req, file, cb) => {
    const allowed = ['video/mp4', 'video/quicktime', 'video/avi', 'video/x-msvideo'];
    allowed.includes(file.mimetype) ? cb(null, true) : cb(new Error('Format vidéo non supporté'));
  }
});

// ── Stockage en mémoire (remplacer par DB en production) ──────────────────────
// En production, utiliser les modèles Sequelize (Advertisement)
let textAds = [];
let videoAds = [];

// ── Utilitaires ───────────────────────────────────────────────────────────────
const getAIImprovement = async (content, platforms, language, agentOrchestrator) => {
  try {
    const platformStr = platforms.join(', ');
    const prompt = `Tu es le CMO IA de DLA Registry, une plateforme SaaS de gestion de licences logicielles.
    
Améliore cette annonce publicitaire pour les plateformes: ${platformStr}
Langue: ${language}
Budget: zéro (stratégie organique uniquement)

Annonce originale:
"${content}"

Instructions:
- Adapte le ton pour chaque plateforme
- Ajoute des hashtags pertinents (max 10)
- Optimise la longueur pour chaque plateforme
- Mets en avant: "Le Stripe des licences logicielles"
- Cible: développeurs, éditeurs de logiciels, startups africaines
- Inclus un call-to-action clair vers dla.djologbaha.com

Retourne uniquement le texte amélioré, sans explication.`;

    const response = await agentOrchestrator.sendMessage([
      { role: 'user', content: prompt }
    ], 'CMO');

    return response?.content || content;
  } catch (err) {
    logger.error('Erreur amélioration IA:', err.message);
    return content;
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// ANNONCES TEXTE
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/v1/ads/text — Liste des annonces texte
router.get('/text', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), (req, res) => {
  res.json({ success: true, ads: textAds });
});

// POST /api/v1/ads/text — Créer une annonce texte
router.post('/text', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), (req, res) => {
  try {
    const { content, platforms, language, type, schedule } = req.body;

    if (!content?.trim()) {
      return res.status(400).json({ success: false, message: 'Contenu requis' });
    }
    if (!platforms?.length) {
      return res.status(400).json({ success: false, message: 'Au moins une plateforme requise' });
    }

    const ad = {
      id: uuidv4(),
      content: content.trim(),
      platforms: platforms || ['linkedin'],
      language: language || 'fr',
      type: type || 'promotion',
      status: 'draft',
      improved_content: null,
      schedule: schedule || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    textAds.unshift(ad);

    logger.info(`Nouvelle annonce texte créée: ${ad.id}`);
    res.status(201).json({ success: true, ad });
  } catch (err) {
    logger.error('Erreur création annonce:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/v1/ads/text/:id/improve — Améliorer avec CMO IA
router.post('/text/:id/improve', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const ad = textAds.find(a => a.id === req.params.id);
    if (!ad) return res.status(404).json({ success: false, message: 'Annonce introuvable' });

    // Marquer comme "en cours d'amélioration"
    ad.status = 'improving';
    ad.updated_at = new Date().toISOString();

    res.json({ success: true, message: 'CMO IA améliore votre annonce...' });

    // Amélioration asynchrone
    setImmediate(async () => {
      try {
        // Importer l'orchestrateur
        const AgentOrchestrator = require('../agents/AgentOrchestrator');
        const orchestrator = new AgentOrchestrator();

        const improved = await getAIImprovement(
          ad.content, ad.platforms, ad.language, orchestrator
        );

        ad.improved_content = improved;
        ad.status = 'ready';
        ad.updated_at = new Date().toISOString();

        logger.info(`Annonce ${ad.id} améliorée par CMO IA`);
      } catch (err) {
        ad.status = 'draft';
        logger.error('Erreur amélioration CMO IA:', err.message);
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/v1/ads/text/:id/publish — Diffuser une annonce
router.post('/text/:id/publish', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const ad = textAds.find(a => a.id === req.params.id);
    if (!ad) return res.status(404).json({ success: false, message: 'Annonce introuvable' });

    const content = ad.improved_content || ad.content;
    const results = {};

    // Diffusion sur chaque plateforme
    for (const platform of ad.platforms) {
      try {
        const publisher = require('../services/publishers')[platform];
        if (publisher) {
          await publisher.publish({ content, language: ad.language });
          results[platform] = 'published';
        } else {
          // Simuler si pas encore configuré
          results[platform] = 'simulated';
          logger.warn(`Publisher ${platform} non configuré — simulation`);
        }
      } catch (err) {
        results[platform] = `error: ${err.message}`;
      }
    }

    ad.status = 'published';
    ad.published_at = new Date().toISOString();
    ad.publish_results = results;
    ad.updated_at = new Date().toISOString();

    logger.info(`Annonce ${ad.id} diffusée sur: ${ad.platforms.join(', ')}`);
    res.json({ success: true, results });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/v1/ads/text/:id — Supprimer une annonce
router.delete('/text/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), (req, res) => {
  const idx = textAds.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Annonce introuvable' });
  textAds.splice(idx, 1);
  res.json({ success: true });
});

// ─────────────────────────────────────────────────────────────────────────────
// VIDÉOS PUBLICITAIRES
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/v1/ads/video — Liste des vidéos
router.get('/video', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), (req, res) => {
  res.json({ success: true, ads: videoAds });
});

// POST /api/v1/ads/video — Upload vidéo
router.post('/video', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'Fichier vidéo requis' });

    const { title, description, platforms, language, schedule } = req.body;

    if (!title?.trim()) return res.status(400).json({ success: false, message: 'Titre requis' });

    const ad = {
      id: uuidv4(),
      title: title.trim(),
      description: description?.trim() || '',
      improved_description: null,
      platforms: JSON.parse(platforms || '["youtube"]'),
      language: language || 'fr',
      status: 'draft',
      file_path: req.file.filename,
      file_size: req.file.size,
      schedule: schedule || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    videoAds.unshift(ad);

    // Amélioration automatique de la description par CMO IA
    setImmediate(async () => {
      try {
        if (ad.description) {
          const AgentOrchestrator = require('../agents/AgentOrchestrator');
          const orchestrator = new AgentOrchestrator();
          const improved = await getAIImprovement(
            ad.description, ad.platforms, ad.language, orchestrator
          );
          ad.improved_description = improved;
          ad.status = 'ready';
          logger.info(`Description vidéo ${ad.id} améliorée`);
        } else {
          ad.status = 'ready';
        }
      } catch { ad.status = 'ready'; }
    });

    logger.info(`Nouvelle vidéo uploadée: ${ad.id} — ${req.file.filename}`);
    res.status(201).json({ success: true, ad });
  } catch (err) {
    logger.error('Erreur upload vidéo:', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/v1/ads/video/:id/publish — Diffuser une vidéo
router.post('/video/:id/publish', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const ad = videoAds.find(a => a.id === req.params.id);
    if (!ad) return res.status(404).json({ success: false, message: 'Vidéo introuvable' });

    ad.status = 'published';
    ad.published_at = new Date().toISOString();

    logger.info(`Vidéo ${ad.id} marquée comme diffusée`);
    res.json({ success: true, message: 'Vidéo diffusée avec succès' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/v1/ads/video/:id — Supprimer une vidéo
router.delete('/video/:id', authenticate, authorize('SUPER_ADMIN', 'ADMIN'), (req, res) => {
  const idx = videoAds.findIndex(a => a.id === req.params.id);
  if (idx === -1) return res.status(404).json({ success: false, message: 'Vidéo introuvable' });

  // Supprimer le fichier physique
  const ad = videoAds[idx];
  const filePath = path.join(uploadDir, ad.file_path);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  videoAds.splice(idx, 1);
  res.json({ success: true });
});

module.exports = router;
