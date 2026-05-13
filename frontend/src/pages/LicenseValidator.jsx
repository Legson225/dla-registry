import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:3000/api/v1';

// ── Génère un machineId stable basé sur le navigateur ──
function getBrowserMachineId() {
  let id = localStorage.getItem('dla_machine_id');
  if (!id) {
    id = 'WEB-' + Math.random().toString(36).slice(2, 10).toUpperCase() +
         '-' + Date.now().toString(36).toUpperCase();
    localStorage.setItem('dla_machine_id', id);
  }
  return id;
}

const TABS = [
  { id: 'validate',   label: '✅ Valider',    desc: 'Vérifier si une licence est active' },
  { id: 'deactivate', label: '🔴 Désactiver', desc: 'Libérer un appareil / désinstallation' },
  { id: 'products',   label: '📦 Produits',   desc: 'Lister tous les produits enregistrés' },
];

function ResultBox({ result }) {
  if (!result) return null;
  const isSuccess = result.success && result.valid !== false;
  return (
    <div style={{
      marginTop: 24, borderRadius: 12, overflow: 'hidden',
      border: `1px solid ${isSuccess ? '#16a34a' : '#dc2626'}`,
    }}>
      <div style={{
        padding: '12px 20px',
        background: isSuccess ? '#052e16' : '#2d0a0a',
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <span style={{ fontSize: 20 }}>{isSuccess ? '✅' : '❌'}</span>
        <span style={{
          fontWeight: 700, fontSize: 14,
          color: isSuccess ? '#4ade80' : '#f87171',
          fontFamily: 'monospace',
        }}>
          {result.message || (isSuccess ? 'Opération réussie' : 'Échec')}
        </span>
      </div>
      {result.license && (
        <div style={{ padding: '16px 20px', background: '#060f06' }}>
          {[
            ['Product Code',  result.license.productCode],
            ['Product Name',  result.license.productName],
            ['Tier',          result.license.tier],
            ['Statut',        result.license.status],
            ['Expiration',    result.license.expiresAt
              ? new Date(result.license.expiresAt).toLocaleString('fr-FR')
              : '∞ Permanent'],
            ['Activations',   result.license.activations
              ? `${result.license.activations.current} / ${result.license.activations.max}`
              : null],
            ['Features',      result.license.features?.length
              ? result.license.features.join(', ')
              : null],
          ].filter(([, v]) => v).map(([label, value]) => (
            <div key={label} style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', padding: '8px 0',
              borderBottom: '1px solid #0d1f0d',
            }}>
              <span style={{ color: '#4b5563', fontSize: 11, letterSpacing: 1.5 }}>
                {label.toUpperCase()}
              </span>
              <span style={{ color: '#4ade80', fontSize: 13, fontFamily: 'monospace' }}>
                {value}
              </span>
            </div>
          ))}
        </div>
      )}
      {result.error && (
        <div style={{ padding: '12px 20px', background: '#1a0505' }}>
          <span style={{ color: '#6b7280', fontSize: 11, letterSpacing: 1.5 }}>CODE ERREUR </span>
          <code style={{ color: '#f87171', fontSize: 13 }}>{result.error}</code>
        </div>
      )}
    </div>
  );
}

function ValidateForm() {
  const [licenseKey,  setLicenseKey]  = useState('');
  const [productCode, setProductCode] = useState('');
  const [machineId,   setMachineId]   = useState(getBrowserMachineId());
  const [appVersion,  setAppVersion]  = useState('');
  const [loading,     setLoading]     = useState(false);
  const [result,      setResult]      = useState(null);

  const handleSubmit = async () => {
    if (!licenseKey || !productCode || !machineId) return;
    setLoading(true);
    setResult(null);
    try {
      const resp = await fetch(`${API_BASE}/sdk/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey, productCode, machineId, appVersion }),
      });
      const data = await resp.json();
      setResult(data);
    } catch {
      setResult({ success: false, error: 'NETWORK_ERROR', message: 'Impossible de contacter le serveur DLA.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 24 }}>
        Vérifie qu'une licence est active et enregistre l'activation de l'appareil.
      </p>
      <Field label="LICENSE KEY *" placeholder="DLA-XXXX-XXXX-XXXX-XXXX" value={licenseKey} onChange={setLicenseKey} />
      <Field label="PRODUCT CODE *" placeholder="DJOLOGBAHA_MINING" value={productCode} onChange={setProductCode} />
      <Field label="MACHINE ID *" placeholder="Identifiant unique de l'appareil" value={machineId} onChange={setMachineId}
        hint="Pré-rempli automatiquement pour ce navigateur" />
      <Field label="APP VERSION" placeholder="2.2.9 (optionnel)" value={appVersion} onChange={setAppVersion} />
      <SubmitBtn label={loading ? 'Validation…' : '✅ Valider la licence'} onClick={handleSubmit} disabled={loading || !licenseKey || !productCode || !machineId} color="#16a34a" />
      <ResultBox result={result} />
    </div>
  );
}

function DeactivateForm() {
  const [licenseKey,  setLicenseKey]  = useState('');
  const [productCode, setProductCode] = useState('');
  const [machineId,   setMachineId]   = useState(getBrowserMachineId());
  const [loading,     setLoading]     = useState(false);
  const [result,      setResult]      = useState(null);

  const handleSubmit = async () => {
    if (!licenseKey || !productCode || !machineId) return;
    setLoading(true);
    setResult(null);
    try {
      const resp = await fetch(`${API_BASE}/sdk/deactivate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey, productCode, machineId }),
      });
      const data = await resp.json();
      setResult({ ...data, valid: data.success });
    } catch {
      setResult({ success: false, error: 'NETWORK_ERROR', message: 'Impossible de contacter le serveur DLA.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 24 }}>
        Libère un appareil et décrémente le compteur d'activations.
      </p>
      <Field label="LICENSE KEY *" placeholder="DLA-XXXX-XXXX-XXXX-XXXX" value={licenseKey} onChange={setLicenseKey} />
      <Field label="PRODUCT CODE *" placeholder="DJOLOGBAHA_MINING" value={productCode} onChange={setProductCode} />
      <Field label="MACHINE ID *" placeholder="Identifiant de l'appareil à désactiver" value={machineId} onChange={setMachineId}
        hint="Pré-rempli avec l'ID de ce navigateur" />
      <SubmitBtn label={loading ? 'Désactivation…' : '🔴 Désactiver cet appareil'} onClick={handleSubmit} disabled={loading || !licenseKey || !productCode || !machineId} color="#dc2626" />
      <ResultBox result={result} />
    </div>
  );
}

function ProductsPanel() {
  const [loading,  setLoading]  = useState(false);
  const [products, setProducts] = useState(null);
  const [error,    setError]    = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`${API_BASE}/sdk/products`);
      const data = await resp.json();
      setProducts(data.data?.products || []);
    } catch {
      setError('Impossible de charger les produits.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <p style={{ color: '#6b7280', fontSize: 13, marginBottom: 24 }}>
        Liste tous les productCodes enregistrés sur DLA Registry.
      </p>
      <SubmitBtn label={loading ? 'Chargement…' : '📦 Charger les produits'} onClick={load} disabled={loading} color="#4f46e5" />
      {error && <p style={{ color: '#ef4444', marginTop: 16, fontSize: 13 }}>{error}</p>}
      {products && (
        <div style={{ marginTop: 24 }}>
          {products.length === 0 ? (
            <p style={{ color: '#4b5563', textAlign: 'center', padding: 32 }}>Aucun produit trouvé.</p>
          ) : products.map((p, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '14px 18px', marginBottom: 8,
              background: '#0d1117', border: '1px solid #1e293b', borderRadius: 10,
            }}>
              <div>
                <code style={{ color: '#818cf8', fontSize: 14, fontFamily: 'monospace' }}>
                  {p.productCode}
                </code>
                <p style={{ color: '#6b7280', fontSize: 12, margin: '4px 0 0' }}>
                  {p.productName} · {p.developerName}
                </p>
              </div>
              <span style={{
                color: '#4ade80', fontWeight: 700, fontSize: 16,
                background: '#052e16', padding: '4px 12px', borderRadius: 20,
              }}>
                {p.licenseCount} licence{p.licenseCount > 1 ? 's' : ''}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Composants utilitaires ──────────────────────────────────────
function Field({ label, placeholder, value, onChange, hint }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={{ display: 'block', color: '#475569', fontSize: 11, letterSpacing: 1.5, marginBottom: 8 }}>
        {label}
      </label>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: '100%', boxSizing: 'border-box',
          background: '#0a0f1a', border: '1px solid #1e293b',
          borderRadius: 8, padding: '11px 14px',
          color: '#e2e8f0', fontSize: 13,
          fontFamily: "'Fira Code', monospace", outline: 'none',
        }}
        onFocus={e => e.target.style.borderColor = '#4f46e5'}
        onBlur={e => e.target.style.borderColor = '#1e293b'}
      />
      {hint && <p style={{ color: '#374151', fontSize: 11, marginTop: 4 }}>{hint}</p>}
    </div>
  );
}

function SubmitBtn({ label, onClick, disabled, color }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        width: '100%', padding: '13px',
        background: disabled ? '#1e293b' : color,
        color: disabled ? '#4b5563' : '#fff',
        border: 'none', borderRadius: 10,
        cursor: disabled ? 'not-allowed' : 'pointer',
        fontSize: 14, fontFamily: "'IBM Plex Mono', monospace",
        fontWeight: 700, letterSpacing: 0.5,
        transition: 'all 0.2s',
      }}
    >
      {label}
    </button>
  );
}

// ── PAGE PRINCIPALE ─────────────────────────────────────────────
export default function LicenseValidator() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('validate');

  return (
    <div style={{
      minHeight: '100vh', background: '#070b14',
      color: '#e2e8f0', fontFamily: "'IBM Plex Mono', monospace",
      padding: '32px 24px',
    }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>

        {/* ── HEADER ── */}
        <div style={{ marginBottom: 36 }}>
          <button onClick={() => navigate('/dashboard')}
            style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, marginBottom: 20, padding: 0 }}>
            ← Tableau de bord
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{
              width: 56, height: 56, borderRadius: 14,
              background: 'linear-gradient(135deg, #1d4ed8, #4f46e5)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 26, boxShadow: '0 0 40px rgba(79,70,229,0.4)',
            }}>🔐</div>
            <div>
              <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: '#f1f5f9', letterSpacing: '-0.5px' }}>
                Validation de Licences
              </h1>
              <p style={{ color: '#475569', fontSize: 12, margin: '4px 0 0' }}>
                DLA Registry SDK — endpoint /api/v1/sdk
              </p>
            </div>
          </div>
        </div>

        {/* ── TABS ── */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 28, background: '#0d1117', padding: 4, borderRadius: 12, border: '1px solid #1e293b' }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1, padding: '10px 8px', border: 'none', borderRadius: 8,
                background: activeTab === tab.id ? '#1e293b' : 'transparent',
                color: activeTab === tab.id ? '#e2e8f0' : '#475569',
                cursor: 'pointer', fontFamily: 'inherit', fontSize: 12,
                fontWeight: activeTab === tab.id ? 700 : 400,
                transition: 'all 0.15s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── PANNEAU ACTIF ── */}
        <div style={{ background: '#0d1117', border: '1px solid #1e293b', borderRadius: 16, padding: 28 }}>
          <h2 style={{ margin: '0 0 4px 0', fontSize: 16, fontWeight: 700, color: '#94a3b8' }}>
            {TABS.find(t => t.id === activeTab)?.label}
          </h2>
          <p style={{ color: '#374151', fontSize: 11, margin: '0 0 24px', letterSpacing: 0.5 }}>
            POST /api/v1/sdk/{activeTab === 'products' ? 'products (GET)' : activeTab}
          </p>
          <hr style={{ border: 'none', borderTop: '1px solid #111827', marginBottom: 24 }} />

          {activeTab === 'validate'   && <ValidateForm />}
          {activeTab === 'deactivate' && <DeactivateForm />}
          {activeTab === 'products'   && <ProductsPanel />}
        </div>

        {/* ── INFO BOX ── */}
        <div style={{ marginTop: 24, background: '#080c14', border: '1px solid #1e293b', borderRadius: 12, padding: '16px 20px' }}>
          <p style={{ color: '#374151', fontSize: 11, letterSpacing: 1, margin: '0 0 10px' }}>
            💡 RAPPEL — CHAMPS REQUIS POUR VALIDER
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { label: 'licenseKey',  hint: 'Depuis /apps/…/ids', color: '#818cf8' },
              { label: 'productCode', hint: 'ex: DJOLOGBAHA_MINING', color: '#a78bfa' },
              { label: 'machineId',   hint: 'ID de l\'appareil', color: '#4ade80' },
            ].map(f => (
              <div key={f.label} style={{
                background: '#0d1117', border: '1px solid #1e293b',
                borderRadius: 8, padding: '8px 12px', flex: '1 1 auto',
              }}>
                <code style={{ color: f.color, fontSize: 12 }}>{f.label}</code>
                <p style={{ color: '#4b5563', fontSize: 11, margin: '3px 0 0' }}>{f.hint}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
