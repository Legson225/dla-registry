// src/pages/ApiDocs.jsx
// DLA Registry v2.2.9 — Documentation API Publique
import { useState } from 'react';

// ── Données de la documentation ──────────────────────────────
const BASE_URL = 'https://api.dla-registry.com/api/v1';

const ENDPOINTS = [
  {
    category: 'Authentification',
    icon: '🔐',
    color: '#6366f1',
    endpoints: [
      {
        method: 'POST', path: '/auth/register',
        label: 'Créer un compte',
        description: 'Inscrit un nouveau développeur sur DLA Registry.',
        auth: false,
        body: { email: 'dev@example.com', password: 'MonMotDePasse8!', firstName: 'Jean', lastName: 'Dupont' },
        response: { success: true, data: { user: { id: 'uuid', email: 'dev@example.com', tier: 'FREE', role: 'USER' }, token: 'eyJhbGci...' } },
      },
      {
        method: 'POST', path: '/auth/login',
        label: 'Connexion',
        description: 'Authentifie un utilisateur et retourne un JWT.',
        auth: false,
        body: { email: 'dev@example.com', password: 'MonMotDePasse8!' },
        response: { success: true, data: { token: 'eyJhbGci...', user: { id: 'uuid', tier: 'PREMIUM' } } },
      },
      {
        method: 'POST', path: '/auth/logout',
        label: 'Déconnexion',
        description: 'Invalide le token de session.',
        auth: true,
        body: null,
        response: { success: true, message: 'Déconnecté avec succès' },
      },
    ],
  },
  {
    category: 'Licences',
    icon: '🔑',
    color: '#f59e0b',
    endpoints: [
      {
        method: 'POST', path: '/licenses',
        label: 'Créer une licence',
        description: 'Crée une nouvelle licence pour un produit logiciel.',
        auth: true,
        body: { productName: 'MonApp Pro', tier: 'PREMIUM', maxActivations: 5, expiresAt: '2025-12-31' },
        response: { success: true, data: { license: { id: 'uuid', licenseKey: 'DLA-XXXX-XXXX-XXXX-XXXX', status: 'ACTIVE', tier: 'PREMIUM' } } },
      },
      {
        method: 'GET', path: '/licenses',
        label: 'Lister mes licences',
        description: 'Retourne toutes les licences de l\'utilisateur connecté.',
        auth: true,
        body: null,
        response: { success: true, data: { licenses: [{ id: 'uuid', productName: 'MonApp Pro', licenseKey: 'DLA-XXXX-...', status: 'ACTIVE', currentActivations: 2, maxActivations: 5 }], total: 1 } },
      },
      {
        method: 'POST', path: '/licenses/validate',
        label: 'Valider une licence',
        description: 'Vérifie la validité d\'une clé de licence. Endpoint principal pour votre application.',
        auth: false,
        badge: 'Public',
        body: { licenseKey: 'DLA-XXXX-XXXX-XXXX-XXXX', productName: 'MonApp Pro', machineId: 'machine-fingerprint-hash' },
        response: { success: true, data: { valid: true, tier: 'PREMIUM', expiresAt: '2025-12-31', activationsLeft: 3 } },
      },
      {
        method: 'GET', path: '/licenses/:id',
        label: 'Détail d\'une licence',
        description: 'Retourne les détails complets d\'une licence spécifique.',
        auth: true,
        body: null,
        response: { success: true, data: { license: { id: 'uuid', productName: 'MonApp Pro', licenseKey: 'DLA-XXXX-...', status: 'ACTIVE', tier: 'PREMIUM', currentActivations: 2, maxActivations: 5, createdAt: '2024-01-01' } } },
      },
      {
        method: 'POST', path: '/licenses/:id/revoke',
        label: 'Révoquer une licence',
        description: 'Révoque une licence active. Action irréversible.',
        auth: true,
        body: null,
        response: { success: true, data: { license: { status: 'REVOKED' } } },
      },
      {
        method: 'POST', path: '/licenses/:id/activate',
        label: 'Activer une licence',
        description: 'Active une licence sur une machine spécifique.',
        auth: true,
        body: { machineId: 'machine-fingerprint', machineName: 'MacBook Pro M3' },
        response: { success: true, data: { activated: true, activationsUsed: 3, activationsLeft: 2 } },
      },
    ],
  },
  {
    category: 'Clés API',
    icon: '🗝️',
    color: '#10b981',
    endpoints: [
      {
        method: 'POST', path: '/api-keys',
        label: 'Créer une clé API',
        description: 'Génère une nouvelle clé API pour l\'intégration.',
        auth: true,
        body: { name: 'Production API Key', permissions: ['licenses:read', 'licenses:validate'] },
        response: { success: true, data: { apiKey: { key: 'dla_live_xxxxxxxxxxxx', name: 'Production API Key', permissions: ['licenses:read'] } } },
      },
      {
        method: 'GET', path: '/api-keys',
        label: 'Lister les clés API',
        description: 'Retourne toutes les clés API de l\'utilisateur.',
        auth: true,
        body: null,
        response: { success: true, data: { apiKeys: [{ id: 'uuid', name: 'Production', lastUsed: '2024-01-15', active: true }] } },
      },
      {
        method: 'DELETE', path: '/api-keys/:id',
        label: 'Supprimer une clé API',
        description: 'Révoque et supprime une clé API.',
        auth: true,
        body: null,
        response: { success: true, message: 'Clé API supprimée' },
      },
    ],
  },
  {
    category: 'Agents IA',
    icon: '🤖',
    color: '#8b5cf6',
    endpoints: [
      {
        method: 'POST', path: '/chat/message',
        label: 'Envoyer un message',
        description: 'Communique avec l\'un des 14 agents IA spécialisés de DLA Registry.',
        auth: true,
        body: { message: 'Comment intégrer DLA Registry dans mon app Node.js ?', sessionId: 'uuid-session', agentType: 'SUPPORT' },
        response: { success: true, data: { message: { content: 'Pour intégrer DLA Registry dans Node.js...', agentType: 'SUPPORT', tokens: { total: 256 } } } },
        note: 'agentType: SUPPORT | SALES | LICENSE_MANAGER | ONBOARDING | EMAIL | MARKETING | ADVERTISING | SECURITY | UPDATES | LEGAL | FINANCE | DEVOPS | COMPLIANCE | GENERAL',
      },
      {
        method: 'GET', path: '/chat/agents',
        label: 'Lister les agents',
        description: 'Retourne la liste de tous les agents IA disponibles.',
        auth: false,
        badge: 'Public',
        body: null,
        response: { success: true, data: { agents: [{ type: 'SUPPORT', icon: '🎯', label: 'Support Technique', description: 'Résolution de problèmes techniques' }] } },
      },
    ],
  },
  {
    category: 'Analytics',
    icon: '📊',
    color: '#3b82f6',
    endpoints: [
      {
        method: 'GET', path: '/analytics/dashboard',
        label: 'Tableau de bord',
        description: 'Statistiques globales de l\'utilisateur.',
        auth: true,
        body: null,
        response: { success: true, data: { stats: { totalLicenses: 12, activeLicenses: 8, recentValidations: 450, totalValidations: 3200 } } },
      },
      {
        method: 'GET', path: '/analytics/validations',
        label: 'Statistiques validations',
        description: 'Détail des validations de licences sur une période.',
        auth: true,
        body: null,
        response: { success: true, data: { total: 3200, successful: 3100, failed: 100, period: '30d' } },
      },
    ],
  },
];

const SDK_EXAMPLES = {
  nodejs: `// Installation
npm install dla-registry-sdk

// Validation de licence (côté serveur)
const DLA = require('dla-registry-sdk');
const client = new DLA({ apiKey: 'dla_live_xxxx' });

async function checkLicense(licenseKey) {
  const result = await client.licenses.validate({
    licenseKey,
    productName: 'MonApp Pro',
    machineId: require('machine-id').machineIdSync()
  });

  if (result.valid) {
    console.log('✅ Licence valide — Tier:', result.tier);
    return true;
  }
  return false;
}`,

  python: `# Installation
pip install dla-registry

# Validation de licence
from dla_registry import DLAClient

client = DLAClient(api_key='dla_live_xxxx')

def check_license(license_key: str) -> bool:
    result = client.licenses.validate(
        license_key=license_key,
        product_name='MonApp Pro',
        machine_id=get_machine_id()
    )
    if result['valid']:
        print(f"✅ Licence valide — Tier: {result['tier']}")
        return True
    return False`,

  php: `<?php
// Installation
// composer require djologbaha/dla-registry-php

use DLARegistry\\Client;

$client = new Client(['api_key' => 'dla_live_xxxx']);

function checkLicense(string $licenseKey): bool {
    global $client;
    $result = $client->licenses->validate([
        'licenseKey'  => $licenseKey,
        'productName' => 'MonApp Pro',
        'machineId'   => getMachineId()
    ]);
    return $result['valid'] ?? false;
}`,

  curl: `# Validation de licence (sans SDK)
curl -X POST https://api.dla-registry.com/api/v1/licenses/validate \\
  -H "Content-Type: application/json" \\
  -d '{
    "licenseKey": "DLA-XXXX-XXXX-XXXX-XXXX",
    "productName": "MonApp Pro",
    "machineId": "machine-fingerprint-hash"
  }'

# Créer une licence (avec token JWT)
curl -X POST https://api.dla-registry.com/api/v1/licenses \\
  -H "Authorization: Bearer eyJhbGci..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "productName": "MonApp Pro",
    "tier": "PREMIUM",
    "maxActivations": 5
  }'`,
};

const METHOD_COLORS = { GET: '#10b981', POST: '#6366f1', PUT: '#f59e0b', DELETE: '#ef4444', PATCH: '#8b5cf6' };

export default function ApiDocs() {
  const [activeCategory, setActiveCategory] = useState(ENDPOINTS[0].category);
  const [activeEndpoint, setActiveEndpoint] = useState(ENDPOINTS[0].endpoints[0]);
  const [activeTab, setActiveTab] = useState('response');
  const [activeLang, setActiveLang] = useState('nodejs');
  const [copied, setCopied] = useState('');

  const copyText = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  const activeGroup = ENDPOINTS.find(g => g.category === activeCategory);

  return (
    <div style={{ minHeight: '100vh', background: '#020818', display: 'flex', flexDirection: 'column', fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }}>

      {/* ── Top Nav ── */}
      <div style={{ background: '#041230', borderBottom: '1px solid #1e3a5f', padding: '0 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '56px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img src="/favicon-32x32.png" alt="DLA" style={{ width: '24px', height: '24px', borderRadius: '4px' }} onError={e => e.target.style.display = 'none'} />
          <span style={{ color: '#d4a017', fontWeight: '700', fontSize: '15px', letterSpacing: '0.05em' }}>DLA Registry</span>
          <span style={{ color: '#334155', fontSize: '16px' }}>·</span>
          <span style={{ color: '#64748b', fontSize: '13px' }}>Documentation API</span>
          <span style={{ background: '#1e3a5f', color: '#60a5fa', padding: '2px 8px', borderRadius: '4px', fontSize: '11px' }}>v2.2.9</span>
        </div>
        <div style={{ display: 'flex', gap: '20px' }}>
          <a href="/dashboard" style={{ color: '#64748b', textDecoration: 'none', fontSize: '13px' }}>← App</a>
          <a href="https://console.groq.com" target="_blank" rel="noreferrer" style={{ color: '#64748b', textDecoration: 'none', fontSize: '13px' }}>Groq AI</a>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* ── Sidebar ── */}
        <div style={{ width: '260px', background: '#041230', borderRight: '1px solid #1e3a5f', overflowY: 'auto', flexShrink: 0 }}>
          <div style={{ padding: '20px 16px' }}>
            <p style={{ color: '#475569', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 12px', fontFamily: 'sans-serif' }}>Référence API</p>
            {ENDPOINTS.map(group => (
              <div key={group.category} style={{ marginBottom: '6px' }}>
                <button onClick={() => { setActiveCategory(group.category); setActiveEndpoint(group.endpoints[0]); }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '8px 10px', borderRadius: '6px', border: 'none', cursor: 'pointer',
                    background: activeCategory === group.category ? `${group.color}18` : 'transparent',
                    color: activeCategory === group.category ? group.color : '#64748b',
                    fontSize: '13px', fontWeight: activeCategory === group.category ? '600' : '400',
                    textAlign: 'left', fontFamily: 'sans-serif',
                  }}>
                  <span>{group.icon}</span>
                  <span>{group.category}</span>
                  <span style={{ marginLeft: 'auto', background: '#0f172a', color: '#475569', padding: '1px 6px', borderRadius: '10px', fontSize: '11px' }}>
                    {group.endpoints.length}
                  </span>
                </button>
                {activeCategory === group.category && (
                  <div style={{ paddingLeft: '12px', marginTop: '2px' }}>
                    {group.endpoints.map(ep => (
                      <button key={ep.path + ep.method}
                        onClick={() => setActiveEndpoint(ep)}
                        style={{
                          width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
                          padding: '6px 10px', borderRadius: '4px', border: 'none', cursor: 'pointer',
                          background: activeEndpoint === ep ? '#0f172a' : 'transparent',
                          color: activeEndpoint === ep ? 'white' : '#64748b',
                          fontSize: '12px', textAlign: 'left', fontFamily: 'sans-serif',
                        }}>
                        <span style={{ color: METHOD_COLORS[ep.method], fontWeight: '700', fontSize: '10px', minWidth: '30px' }}>{ep.method}</span>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ep.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            <div style={{ marginTop: '20px', padding: '0 4px' }}>
              <p style={{ color: '#475569', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.1em', margin: '0 0 12px', fontFamily: 'sans-serif' }}>SDK</p>
              {['nodejs', 'python', 'php', 'curl'].map(lang => (
                <button key={lang} onClick={() => { setActiveCategory('SDK'); setActiveLang(lang); }}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', gap: '8px',
                    padding: '7px 10px', borderRadius: '6px', border: 'none', cursor: 'pointer',
                    background: activeCategory === 'SDK' && activeLang === lang ? '#1e293b' : 'transparent',
                    color: activeCategory === 'SDK' && activeLang === lang ? 'white' : '#64748b',
                    fontSize: '12px', textAlign: 'left', fontFamily: 'sans-serif',
                  }}>
                  <span>{lang === 'nodejs' ? '🟩' : lang === 'python' ? '🐍' : lang === 'php' ? '🐘' : '🌐'}</span>
                  <span>{lang === 'nodejs' ? 'Node.js' : lang === 'python' ? 'Python' : lang === 'php' ? 'PHP' : 'cURL'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Main content ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>

          {activeCategory === 'SDK' ? (
            /* ── SDK Page ── */
            <div style={{ maxWidth: '800px' }}>
              <h1 style={{ color: 'white', fontSize: '24px', margin: '0 0 8px', fontFamily: 'sans-serif' }}>
                SDK & Exemples d'intégration
              </h1>
              <p style={{ color: '#64748b', fontSize: '14px', margin: '0 0 28px', fontFamily: 'sans-serif', lineHeight: 1.6 }}>
                Intégrez DLA Registry dans votre application en quelques lignes de code.
              </p>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                {['nodejs', 'python', 'php', 'curl'].map(lang => (
                  <button key={lang} onClick={() => setActiveLang(lang)}
                    style={{ padding: '6px 16px', borderRadius: '6px', border: `1px solid ${activeLang === lang ? '#6366f1' : '#334155'}`, background: activeLang === lang ? '#6366f118' : 'transparent', color: activeLang === lang ? '#818cf8' : '#64748b', cursor: 'pointer', fontSize: '13px', fontFamily: 'sans-serif' }}>
                    {lang === 'nodejs' ? 'Node.js' : lang === 'python' ? 'Python' : lang === 'php' ? 'PHP' : 'cURL'}
                  </button>
                ))}
              </div>
              <CodeBlock code={SDK_EXAMPLES[activeLang]} lang={activeLang} onCopy={() => copyText(SDK_EXAMPLES[activeLang], 'sdk')} copied={copied === 'sdk'} />
            </div>

          ) : (
            /* ── Endpoint Page ── */
            <div style={{ maxWidth: '900px' }}>
              {/* Header endpoint */}
              <div style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                  <span style={{ background: METHOD_COLORS[activeEndpoint.method] + '22', color: METHOD_COLORS[activeEndpoint.method], padding: '4px 12px', borderRadius: '6px', fontSize: '13px', fontWeight: '700' }}>
                    {activeEndpoint.method}
                  </span>
                  <code style={{ color: '#e2e8f0', fontSize: '16px', background: '#1e293b', padding: '6px 14px', borderRadius: '6px', flex: 1 }}>
                    {BASE_URL}{activeEndpoint.path}
                  </code>
                  <button onClick={() => copyText(`${BASE_URL}${activeEndpoint.path}`, 'url')}
                    style={{ background: '#1e293b', border: '1px solid #334155', color: '#64748b', borderRadius: '6px', padding: '6px 12px', cursor: 'pointer', fontSize: '12px', fontFamily: 'sans-serif' }}>
                    {copied === 'url' ? '✅' : '📋'}
                  </button>
                </div>
                <h2 style={{ color: 'white', fontSize: '20px', margin: '0 0 8px', fontFamily: 'sans-serif' }}>{activeEndpoint.label}</h2>
                <p style={{ color: '#94a3b8', fontSize: '14px', margin: '0 0 12px', fontFamily: 'sans-serif', lineHeight: 1.6 }}>{activeEndpoint.description}</p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <span style={{ background: activeEndpoint.auth ? '#1e3a5f' : '#064e3b', color: activeEndpoint.auth ? '#60a5fa' : '#34d399', padding: '3px 10px', borderRadius: '4px', fontSize: '12px', fontFamily: 'sans-serif' }}>
                    {activeEndpoint.auth ? '🔒 JWT requis' : '🌐 Public'}
                  </span>
                  {activeEndpoint.badge && (
                    <span style={{ background: '#064e3b', color: '#34d399', padding: '3px 10px', borderRadius: '4px', fontSize: '12px', fontFamily: 'sans-serif' }}>
                      ✅ {activeEndpoint.badge}
                    </span>
                  )}
                </div>
              </div>

              {/* Note spéciale */}
              {activeEndpoint.note && (
                <div style={{ background: '#1e3a5f33', border: '1px solid #1e3a5f', borderRadius: '8px', padding: '12px 16px', marginBottom: '20px' }}>
                  <p style={{ color: '#94a3b8', fontSize: '13px', margin: 0, fontFamily: 'sans-serif', lineHeight: 1.6 }}>
                    ℹ️ {activeEndpoint.note}
                  </p>
                </div>
              )}

              {/* Tabs Body / Response */}
              <div style={{ display: 'flex', gap: '2px', marginBottom: '16px', background: '#0f172a', padding: '4px', borderRadius: '8px', width: 'fit-content' }}>
                {[activeEndpoint.body && 'body', 'response', 'headers'].filter(Boolean).map(tab => (
                  <button key={tab} onClick={() => setActiveTab(tab)}
                    style={{ padding: '6px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontSize: '12px', fontFamily: 'sans-serif', background: activeTab === tab ? '#1e293b' : 'transparent', color: activeTab === tab ? 'white' : '#64748b' }}>
                    {tab === 'body' ? '📤 Body' : tab === 'response' ? '📥 Réponse' : '🔤 Headers'}
                  </button>
                ))}
              </div>

              {activeTab === 'body' && activeEndpoint.body && (
                <CodeBlock
                  code={JSON.stringify(activeEndpoint.body, null, 2)}
                  lang="json"
                  label="Request Body"
                  onCopy={() => copyText(JSON.stringify(activeEndpoint.body, null, 2), 'body')}
                  copied={copied === 'body'}
                />
              )}
              {activeTab === 'response' && (
                <CodeBlock
                  code={JSON.stringify(activeEndpoint.response, null, 2)}
                  lang="json"
                  label="200 OK"
                  labelColor="#10b981"
                  onCopy={() => copyText(JSON.stringify(activeEndpoint.response, null, 2), 'resp')}
                  copied={copied === 'resp'}
                />
              )}
              {activeTab === 'headers' && (
                <CodeBlock
                  code={`Content-Type: application/json\n${activeEndpoint.auth ? 'Authorization: Bearer <votre_jwt_token>\n' : ''}X-API-Version: 2.2.9\nAccept: application/json`}
                  lang="text"
                  label="Request Headers"
                  onCopy={() => copyText('', 'headers')}
                  copied={copied === 'headers'}
                />
              )}

              {/* Codes d'erreur */}
              <div style={{ marginTop: '28px' }}>
                <h3 style={{ color: '#94a3b8', fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.08em', margin: '0 0 12px', fontFamily: 'sans-serif' }}>Codes d'erreur</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px' }}>
                  {[
                    { code: '200', label: 'OK', color: '#10b981' },
                    { code: '201', label: 'Created', color: '#10b981' },
                    { code: '400', label: 'Bad Request', color: '#f59e0b' },
                    { code: '401', label: 'Unauthorized', color: '#ef4444' },
                    { code: '403', label: 'Forbidden', color: '#ef4444' },
                    { code: '404', label: 'Not Found', color: '#64748b' },
                    { code: '422', label: 'Unprocessable', color: '#f59e0b' },
                    { code: '429', label: 'Rate Limited', color: '#f97316' },
                    { code: '500', label: 'Server Error', color: '#dc2626' },
                  ].map(e => (
                    <div key={e.code} style={{ background: '#0f172a', border: `1px solid ${e.color}33`, borderRadius: '6px', padding: '8px 12px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <code style={{ color: e.color, fontWeight: '700', fontSize: '13px' }}>{e.code}</code>
                      <span style={{ color: '#64748b', fontSize: '12px', fontFamily: 'sans-serif' }}>{e.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Composant CodeBlock ────────────────────────────────────────
function CodeBlock({ code, label, labelColor, onCopy, copied }) {
  return (
    <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid #1e3a5f', marginBottom: '16px' }}>
      <div style={{ background: '#0f172a', padding: '8px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #1e3a5f' }}>
        {label && (
          <span style={{ color: labelColor || '#64748b', fontSize: '12px', fontFamily: 'sans-serif' }}>{label}</span>
        )}
        <button onClick={onCopy}
          style={{ background: 'transparent', border: 'none', color: copied ? '#10b981' : '#64748b', cursor: 'pointer', fontSize: '12px', fontFamily: 'sans-serif', marginLeft: 'auto' }}>
          {copied ? '✅ Copié' : '📋 Copier'}
        </button>
      </div>
      <pre style={{ background: '#020818', margin: 0, padding: '20px', overflowX: 'auto', fontSize: '13px', lineHeight: 1.7, color: '#e2e8f0' }}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
