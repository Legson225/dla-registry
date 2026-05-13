// ═══════════════════════════════════════════════════════════
// PATCH server.js — Ajouter ces 2 blocs dans votre server.js
// Fichier : C:\dla-registry\backend\src\server.js
// ═══════════════════════════════════════════════════════════

// ── BLOC 1 : Ajouter dans la section "require routes" ─────
// (après les autres require de routes)

const autonomyRoutes  = require('./routes/autonomy.routes');
// Si vous avez aussi les campagnes :
const campaignRoutes  = require('./routes/campaign.routes');


// ── BLOC 2 : Ajouter dans la section "app.use routes" ─────
// (après les autres app.use('/api/v1/...'))

app.use('/api/v1/autonomy',  autonomyRoutes);
app.use('/api/v1/campaigns', campaignRoutes);


// ── BLOC 3 : Ajouter dans startServer() ───────────────────
// (après startScheduler() ou à la fin de startServer)

const { startAutonomyScheduler } = require('./jobs/autonomyScheduler');
startAutonomyScheduler();

// ── BLOC 4 : Ajouter dans AuthController.register() ───────
// (après user.update({ refreshToken }))
// Déclenche la séquence onboarding automatique
const campaignService = require('../services/CampaignService');
campaignService.onUserRegistered(user).catch(() => {});
