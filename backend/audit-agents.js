/**
 * ============================================================
 * DLA REGISTRY - SCRIPT D'AUDIT AGENTS IA
 * Fichier : audit-agents.js
 * Usage   : node audit-agents.js
 * ============================================================
 */

require('dotenv').config();

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001';

const OK   = '✅';
const FAIL = '❌';
const WARN = '⚠️ ';
const INFO = 'ℹ️ ';

let passed = 0;
let failed = 0;

function log(icon, label, detail = '') {
  const color = icon === OK ? '\x1b[32m' : icon === FAIL ? '\x1b[31m' : icon === WARN ? '\x1b[33m' : '\x1b[36m';
  console.log(`${color}${icon} ${label}\x1b[0m${detail ? ' → ' + detail : ''}`);
}

function ok(label, detail)   { passed++; log(OK,   label, detail); }
function fail(label, detail) { failed++; log(FAIL,  label, detail); }
function warn(label, detail) {           log(WARN,  label, detail); }
function info(label, detail) {           log(INFO,  label, detail); }

function section(title) {
  console.log('\n' + '─'.repeat(55));
  console.log(`  ${title}`);
  console.log('─'.repeat(55));
}

// ============================================================
// 1. VÉRIFICATION DES VARIABLES D'ENVIRONNEMENT
// ============================================================
section('1. VARIABLES D\'ENVIRONNEMENT');

if (ANTHROPIC_API_KEY) {
  const masked = ANTHROPIC_API_KEY.substring(0, 20) + '...' + ANTHROPIC_API_KEY.slice(-6);
  ok('ANTHROPIC_API_KEY présente', masked);

  if (ANTHROPIC_API_KEY.startsWith('sk-ant-')) {
    ok('Format de clé valide (sk-ant-...)');
  } else {
    fail('Format de clé invalide', 'Doit commencer par sk-ant-');
  }

  if (ANTHROPIC_API_KEY.length > 50) {
    ok('Longueur de clé correcte', `${ANTHROPIC_API_KEY.length} caractères`);
  } else {
    fail('Clé trop courte', `${ANTHROPIC_API_KEY.length} caractères (attendu >50)`);
  }
} else {
  fail('ANTHROPIC_API_KEY manquante', 'Non définie dans .env ou start.bat');
}

info('Modèle configuré', MODEL);

// ============================================================
// 2. VÉRIFICATION DU PACKAGE @anthropic-ai/sdk
// ============================================================
section('2. PACKAGE @anthropic-ai/sdk');

let Anthropic;
try {
  Anthropic = require('@anthropic-ai/sdk');
  ok('Package @anthropic-ai/sdk installé');
  const version = require('./node_modules/@anthropic-ai/sdk/package.json').version;
  info('Version SDK', version);
} catch (e) {
  fail('Package @anthropic-ai/sdk manquant', 'Lancez: npm install @anthropic-ai/sdk');
  process.exit(1);
}

// ============================================================
// 3. INITIALISATION DU CLIENT
// ============================================================
section('3. INITIALISATION DU CLIENT ANTHROPIC');

let client;
try {
  if (!ANTHROPIC_API_KEY) throw new Error('Clé API manquante');
  client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });
  ok('Client Anthropic initialisé');
} catch (e) {
  fail('Échec initialisation client', e.message);
  process.exit(1);
}

// ============================================================
// 4. TEST DE CONNEXION RÉEL À L'API
// ============================================================
section('4. TEST APPEL API ANTHROPIC (RÉEL)');

async function testAPI() {
  info('Envoi d\'un message test à l\'API...');

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 50,
      messages: [{ role: 'user', content: 'Réponds juste "OK" en un mot.' }],
    });

    const content = response.content?.[0]?.text;
    ok('Appel API réussi !', `Réponse: "${content}"`);
    ok('Modèle accepté', MODEL);
    info('Tokens utilisés', `input:${response.usage?.input_tokens} output:${response.usage?.output_tokens}`);
    return true;

  } catch (e) {
    const status = e.status || e.statusCode || 'N/A';
    const message = e.message || 'Erreur inconnue';
    const errorType = e.error?.type || e.type || '';

    fail(`Appel API échoué (status: ${status})`, message);

    if (status === 401) {
      fail('Clé API invalide ou expirée', 'Vérifiez votre clé sur console.anthropic.com');
    } else if (status === 403) {
      fail('Accès refusé', 'Votre clé n\'a pas accès à ce modèle ou pas de crédits');
    } else if (status === 404) {
      fail('Modèle introuvable', `"${MODEL}" n'existe pas - changez le nom du modèle`);
      warn('Modèles valides', 'claude-3-5-sonnet-20241022 | claude-3-haiku-20240307');
    } else if (status === 429) {
      warn('Rate limit atteint', 'Trop de requêtes - attendez quelques secondes');
    } else if (status === 529) {
      warn('Serveur Anthropic surchargé', 'Réessayez dans quelques minutes');
    } else if (message.includes('ECONNREFUSED') || message.includes('ENOTFOUND')) {
      fail('Pas de connexion Internet', 'Vérifiez votre réseau');
    }

    info('Détail complet erreur', JSON.stringify({ status, message, errorType }));
    return false;
  }
}

// ============================================================
// 5. TEST DES MODÈLES ALTERNATIFS
// ============================================================
async function testModels() {
  section('5. TEST DES MODÈLES DISPONIBLES');

  const models = [
    'claude-3-5-sonnet-20241022',
    'claude-3-haiku-20240307',
    'claude-3-sonnet-20240229',
    'claude-haiku-4-5-20251001',
  ];

  info('Test de chaque modèle...');

  for (const model of models) {
    try {
      const r = await client.messages.create({
        model,
        max_tokens: 10,
        messages: [{ role: 'user', content: 'OK?' }],
      });
      ok(`Modèle OK`, model);
      return model; // retourne le premier modèle qui marche
    } catch (e) {
      const status = e.status || '?';
      fail(`Modèle indisponible (${status})`, model);
    }
  }
  return null;
}

// ============================================================
// 6. VÉRIFICATION DES FICHIERS AGENTS
// ============================================================
section('6. FICHIERS AGENTS IA');

const fs = require('fs');
const path = require('path');

const agentFiles = [
  'src/agents/AgentOrchestrator.js',
  'src/agents/SupportAgent.js',
  'src/agents/SalesAgent.js',
  'src/agents/ChatAgent.js',
  'src/agents/ComplianceAgent.js',
  'src/agents/LicenseManagerAgent.js',
  'src/agents/MessagingAgent.js',
];

agentFiles.forEach(file => {
  if (fs.existsSync(path.join(__dirname, file))) {
    ok(`Fichier présent`, file);
  } else {
    fail(`Fichier manquant`, file);
  }
});

// ============================================================
// RÉSUMÉ FINAL
// ============================================================
async function run() {
  const apiOk = await testAPI();

  if (!apiOk) {
    await testModels();
  }

  section('RÉSUMÉ FINAL');
  console.log(`\n  ${OK} Tests réussis : ${passed}`);
  console.log(`  ${FAIL} Tests échoués : ${failed}`);

  if (failed === 0) {
    console.log('\n\x1b[32m  🎉 TOUT EST OK ! Les agents IA devraient fonctionner.\x1b[0m');
  } else if (!ANTHROPIC_API_KEY) {
    console.log('\n\x1b[31m  ❌ PROBLÈME PRINCIPAL : Clé Anthropic manquante.\x1b[0m');
    console.log('  → Ajoutez dans start.bat : set ANTHROPIC_API_KEY=sk-ant-...');
  } else {
    console.log('\n\x1b[33m  ⚠️  Des problèmes ont été détectés. Lisez les messages ci-dessus.\x1b[0m');
    console.log('  → Modèle recommandé : claude-3-haiku-20240307');
    console.log('  → Vérifiez vos crédits sur : https://console.anthropic.com');
  }

  console.log('\n' + '═'.repeat(55) + '\n');
}

run().catch(e => {
  console.error('\x1b[31m❌ Erreur fatale:\x1b[0m', e.message);
  process.exit(1);
});
