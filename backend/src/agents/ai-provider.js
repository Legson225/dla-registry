/**
 * ============================================================
 *  DLA REGISTRY — AI Provider Manager
 *  DJOLOGBAHA™ Platform
 * ============================================================
 *  Stratégie : GROQ par défaut → bascule automatique vers
 *  Anthropic dès que la clé devient valide.
 *
 *  Vérification toutes les 5 minutes en arrière-plan.
 * ============================================================
 */

const Anthropic = require('@anthropic-ai/sdk');
const Groq = require('groq-sdk');

// ─── Configuration ────────────────────────────────────────────
const CONFIG = {
  // Intervalle de vérification Anthropic (ms) — 5 minutes
  CHECK_INTERVAL_MS: 5 * 60 * 1000,

  // Modèles
  ANTHROPIC_MODEL: 'claude-sonnet-4-6',
  GROQ_MODEL: 'llama-3.3-70b-versatile',

  // Tokens max par réponse
  MAX_TOKENS: 1024,
};

// ─── État interne ─────────────────────────────────────────────
let currentProvider = 'groq';       // 'groq' | 'anthropic'
let anthropicAvailable = false;
let checkTimer = null;

// ─── Clients SDK ──────────────────────────────────────────────
const groqClient = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const anthropicClient = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

// ─── Vérification Anthropic ───────────────────────────────────
async function checkAnthropicAvailability() {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key.length < 50 || key.includes('...')) {
    return false;
  }

  try {
    // Appel minimal pour valider la clé
    await anthropicClient.messages.create({
      model: CONFIG.ANTHROPIC_MODEL,
      max_tokens: 10,
      messages: [{ role: 'user', content: 'ping' }],
    });
    return true;
  } catch (err) {
    // 401 = clé invalide, 429 = rate limit (clé valide !)
    if (err.status === 429) return true;
    return false;
  }
}

// ─── Bascule automatique ──────────────────────────────────────
async function performProviderCheck() {
  const wasAvailable = anthropicAvailable;
  anthropicAvailable = await checkAnthropicAvailability();

  if (anthropicAvailable && currentProvider !== 'anthropic') {
    currentProvider = 'anthropic';
    console.log('✅ [AI Provider] Basculement vers ANTHROPIC CLAUDE — clé valide détectée');
  } else if (!anthropicAvailable && currentProvider !== 'groq') {
    currentProvider = 'groq';
    console.log('⚠️  [AI Provider] Basculement vers GROQ — Anthropic indisponible');
  }

  if (!wasAvailable && anthropicAvailable) {
    console.log('🎉 [AI Provider] Anthropic est maintenant ACTIF — agents Claude opérationnels');
  }
}

// ─── Démarrage du monitoring ──────────────────────────────────
async function initProvider() {
  console.log('🔄 [AI Provider] Initialisation...');

  // Vérification immédiate au démarrage
  await performProviderCheck();

  if (currentProvider === 'groq') {
    console.log('🟡 [AI Provider] Démarrage avec GROQ (Llama 3.3 70B)');
    console.log(`   → Vérification Anthropic toutes les ${CONFIG.CHECK_INTERVAL_MS / 60000} minutes`);
  } else {
    console.log('🟢 [AI Provider] Démarrage avec ANTHROPIC CLAUDE');
  }

  // Monitoring périodique
  checkTimer = setInterval(performProviderCheck, CONFIG.CHECK_INTERVAL_MS);

  return currentProvider;
}

// ─── Méthode principale : appel IA unifié ─────────────────────
/**
 * Envoie un message à l'IA active (GROQ ou Anthropic)
 * @param {string} systemPrompt  - Rôle/instructions de l'agent
 * @param {string} userMessage   - Message de l'utilisateur
 * @param {Array}  history       - Historique [{role, content}]
 * @returns {Promise<string>}    - Réponse texte de l'IA
 */
async function chat(systemPrompt, userMessage, history = []) {
  const messages = [
    ...history,
    { role: 'user', content: userMessage },
  ];

  if (currentProvider === 'anthropic') {
    return await _callAnthropic(systemPrompt, messages);
  } else {
    return await _callGroq(systemPrompt, messages);
  }
}

// ─── Appel Anthropic ──────────────────────────────────────────
async function _callAnthropic(systemPrompt, messages) {
  try {
    const response = await anthropicClient.messages.create({
      model: CONFIG.ANTHROPIC_MODEL,
      max_tokens: CONFIG.MAX_TOKENS,
      system: systemPrompt,
      messages,
    });
    return response.content[0].text;
  } catch (err) {
    console.error('❌ [Anthropic] Erreur:', err.message);
    // Fallback automatique vers GROQ en cas d'erreur
    console.warn('↩️  [AI Provider] Fallback temporaire vers GROQ');
    return await _callGroq(systemPrompt, messages);
  }
}

// ─── Appel GROQ ───────────────────────────────────────────────
async function _callGroq(systemPrompt, messages) {
  const response = await groqClient.chat.completions.create({
    model: CONFIG.GROQ_MODEL,
    max_tokens: CONFIG.MAX_TOKENS,
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages,
    ],
  });
  return response.choices[0].message.content;
}

// ─── Utilitaires ──────────────────────────────────────────────
function getStatus() {
  return {
    provider: currentProvider,
    model: currentProvider === 'anthropic' ? CONFIG.ANTHROPIC_MODEL : CONFIG.GROQ_MODEL,
    anthropicAvailable,
    checkIntervalMinutes: CONFIG.CHECK_INTERVAL_MS / 60000,
  };
}

function stopMonitoring() {
  if (checkTimer) {
    clearInterval(checkTimer);
    checkTimer = null;
    console.log('🛑 [AI Provider] Monitoring arrêté');
  }
}

// ─── Exports ──────────────────────────────────────────────────
module.exports = {
  initProvider,
  chat,
  getStatus,
  stopMonitoring,
  performProviderCheck, // pour forcer une vérification manuelle
};
