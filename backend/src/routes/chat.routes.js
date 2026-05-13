// src/routes/chat.routes.js
// DLA Registry v2.2.9 — Routes Chat & Agents IA
const express = require('express');
const router = express.Router();
const ChatController = require('../controllers/ChatController');
const { authenticate } = require('../middleware/auth.middleware');

// ── Routes PUBLIQUES ──────────────────────────────────────────
// GET  /api/v1/chat/agents — Liste tous les agents IA disponibles
router.get('/agents', ChatController.getAgents);

// ── Routes PROTÉGÉES (JWT requis) ─────────────────────────────
// POST /api/v1/chat/message — Envoyer un message à un agent
router.post('/message', authenticate, ChatController.sendMessage);

// GET  /api/v1/chat/sessions — Sessions de conversation
router.get('/sessions', authenticate, ChatController.getSessions);

// GET  /api/v1/chat/history/:sessionId — Historique d'une session
router.get('/history/:sessionId', authenticate, ChatController.getHistory);

// DELETE /api/v1/chat/session/:sessionId — Supprimer une session
router.delete('/session/:sessionId', authenticate, ChatController.deleteSession);

module.exports = router;
