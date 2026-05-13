import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';

const STATUS_COLOR = {
  ACTIVE:    { bg: '#0d2e1a', text: '#22c55e' },
  EXPIRED:   { bg: '#2e1a0d', text: '#f97316' },
  REVOKED:   { bg: '#2e0d0d', text: '#ef4444' },
  SUSPENDED: { bg: '#2a2a0d', text: '#eab308' },
  INACTIVE:  { bg: '#1a1a2e', text: '#6366f1' },
};

const TIER_COLOR = {
  FREE:       '#64748b',
  PREMIUM:    '#a855f7',
  ENTERPRISE: '#3b82f6',
  LIFETIME:   '#f59e0b',
};

function CopyBtn({ value }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(String(value)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };
  return (
    <button
      onClick={handleCopy}
      style={{
        background: '#1e293b', border: '1px solid #334155', color: copied ? '#22c55e' : '#818cf8',
        width: 30, height: 30, borderRadius: 6, cursor: 'pointer',
        fontSize: 13, flexShrink: 0, display: 'inline-flex',
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      {copied ? '✓' : '⎘'}
    </button>
  );
}

function IDRow({ label, value, color = '#e2e8f0', mono = true }) {
  if (!value) return null;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '11px 0', borderBottom: '1px solid #1a2235', gap: 12,
    }}>
      <span style={{ color: '#4b5563', fontSize: 11, letterSpacing: 1.5, flexShrink: 0, minWidth: 140 }}>
        {label}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, justifyContent: 'flex-end' }}>
        <span style={{
          color, fontSize: 13, fontFamily: mono ? "'Fira Code', monospace" : 'inherit',
          wordBreak: 'break-all', textAlign: 'right',
        }}>
          {value}
        </span>
        <CopyBtn value={value} />
      </div>
    </div>
  );
}

function LicenseCard({ l, product }) {
  const [open, setOpen] = useState(false);
  const sc = STATUS_COLOR[l.status] || STATUS_COLOR.INACTIVE;

  return (
    <div style={{
      background: '#0d1117', border: `1px solid ${open ? '#4f46e5' : '#1e293b'}`,
      borderRadius: 12, overflow: 'hidden', marginBottom: 10,
      transition: 'border-color 0.2s',
    }}>
      {/* ─── HEADER CLIQUABLE ─── */}
      <button
        onClick={() => setOpen(prev => !prev)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', padding: '14px 18px',
          background: open ? '#0f172a' : 'transparent',
          border: 'none', cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{
            fontSize: 10, fontWeight: 700, letterSpacing: 0.5,
            padding: '3px 10px', borderRadius: 20,
            background: sc.bg, color: sc.text,
          }}>
            {l.status}
          </span>
          <span style={{ color: TIER_COLOR[l.tier] || '#64748b', fontWeight: 700, fontSize: 12 }}>
            {l.tier}
          </span>
          <code style={{ color: '#6b7280', fontSize: 12, fontFamily: 'monospace' }}>
            {l.licenseKey ? l.licenseKey.slice(0, 20) + '…' : '—'}
          </code>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 }}>
          {l.user?.email && (
            <span style={{ color: '#6b7280', fontSize: 12 }}>{l.user.email}</span>
          )}
          <span style={{
            color: open ? '#818cf8' : '#475569', fontSize: 16, fontWeight: 700,
            transition: 'transform 0.2s', display: 'inline-block',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }}>
            ▼
          </span>
        </div>
      </button>

      {/* ─── CORPS EXPANDABLE ─── */}
      {open && (
        <div style={{ padding: '16px 20px 20px', borderTop: '1px solid #1e293b' }}>
          <IDRow label="LICENSE ID"    value={l.id}                  color="#f59e0b" />
          <IDRow label="LICENSE KEY"   value={l.licenseKey}          color="#818cf8" />
          <IDRow label="PRODUCT CODE"  value={product.productCode}   color="#a78bfa" />
          <IDRow label="TIER"          value={l.tier}   mono={false} color={TIER_COLOR[l.tier]} />
          <IDRow label="STATUT"        value={l.status} mono={false} color={sc.text} />
          {l.user && (
            <>
              <IDRow label="USER ID"    value={l.user.id}    color="#94a3b8" />
              <IDRow label="USER EMAIL" value={l.user.email} mono={false} color="#94a3b8" />
              <IDRow label="USER NOM"   value={l.user.name}  mono={false} color="#94a3b8" />
            </>
          )}
          <IDRow
            label="EXPIRATION"
            value={l.expiresAt
              ? new Date(l.expiresAt).toLocaleString('fr-FR')
              : '∞ Permanent'}
            mono={false}
            color={l.expiresAt && new Date(l.expiresAt) < new Date() ? '#ef4444' : '#4ade80'}
          />
          <IDRow
            label="CRÉÉE LE"
            value={new Date(l.createdAt).toLocaleString('fr-FR')}
            mono={false} color="#475569"
          />

          {/* Payload JSON */}
          <div style={{
            background: '#080c14', border: '1px solid #1e293b',
            borderRadius: 10, marginTop: 16, overflow: 'hidden',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '10px 16px', borderBottom: '1px solid #111827',
            }}>
              <span style={{ color: '#475569', fontSize: 11, letterSpacing: 1 }}>
                PAYLOAD SDK / API
              </span>
              <CopyBtn value={JSON.stringify({
                productCode: product.productCode,
                licenseKey:  l.licenseKey,
                licenseId:   l.id,
              }, null, 2)} />
            </div>
            <pre style={{
              margin: 0, padding: '14px 16px',
              color: '#4ade80', fontSize: 12, lineHeight: 1.7,
              overflowX: 'auto', fontFamily: "'Fira Code', monospace",
            }}>
{JSON.stringify({
  productCode: product.productCode,
  licenseKey:  l.licenseKey,
  licenseId:   l.id,
}, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AppIDs() {
  const { productCode } = useParams();
  const navigate = useNavigate();

  const [data, setData]             = useState(null);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState(null);
  const [search, setSearch]         = useState('');
  const [filterTier, setFilterTier] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  useEffect(() => {
    api.get(`/apps/${productCode}`)
      .then(res => setData(res.data.data))
      .catch(err => setError(err.response?.data?.message || 'Erreur de chargement'))
      .finally(() => setLoading(false));
  }, [productCode]);

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', background: '#0a0a0f' }}>
      <div style={{ width: 40, height: 40, border: '3px solid #1e293b', borderTop: '3px solid #6366f1', borderRadius: '50%' }} />
      <p style={{ color: '#6b7280', marginTop: 16, fontFamily: 'monospace' }}>Chargement…</p>
    </div>
  );

  if (error) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', background: '#0a0a0f' }}>
      <p style={{ color: '#ef4444' }}>{error}</p>
    </div>
  );

  const { product, licenses } = data;

  const filtered = licenses.filter(l => {
    const matchTier   = filterTier   === 'ALL' || l.tier   === filterTier;
    const matchStatus = filterStatus === 'ALL' || l.status === filterStatus;
    const q = search.toLowerCase();
    const matchSearch = !q ||
      (l.licenseKey || '').toLowerCase().includes(q) ||
      (l.id || '').toLowerCase().includes(q) ||
      (l.user?.email || '').toLowerCase().includes(q);
    return matchTier && matchStatus && matchSearch;
  });

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0f', color: '#e2e8f0', fontFamily: "'IBM Plex Mono', monospace", padding: '32px 24px', maxWidth: 960, margin: '0 auto' }}>

      {/* ── BREADCRUMB ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 24 }}>
        <button onClick={() => navigate('/dashboard/apps')} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13 }}>
          Mes apps
        </button>
        <span style={{ color: '#374151' }}>/</span>
        <button onClick={() => navigate(`/dashboard/apps/${productCode}`)} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13 }}>
          {product.productName}
        </button>
        <span style={{ color: '#374151' }}>/</span>
        <span style={{ color: '#818cf8' }}>IDs</span>
      </div>

      {/* ── TITRE ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 28 }}>
        <div style={{ width: 52, height: 52, borderRadius: 12, background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 900, color: '#fff', flexShrink: 0 }}>
          {product.productName?.[0]?.toUpperCase()}
        </div>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#f1f5f9' }}>
            Identifiants — {product.productName}
          </h1>
          <p style={{ color: '#475569', fontSize: 12, marginTop: 4 }}>
            Tous les IDs utilisables dans votre intégration SDK/API
          </p>
        </div>
      </div>

      {/* ── IDs GLOBAUX ── */}
      <div style={{ background: '#0d1117', border: '1px solid #1e293b', borderRadius: 12, padding: 20, marginBottom: 28 }}>
        <h3 style={{ margin: '0 0 16px 0', fontSize: 13, color: '#64748b', letterSpacing: 1 }}>
          🔑 IDs globaux de l'application
        </h3>
        <IDRow label="PRODUCT CODE"    value={product.productCode}    color="#818cf8" />
        <IDRow label="DEVELOPER NAME"  value={product.developerName}  color="#a78bfa" mono={false} />
        <IDRow label="DEVELOPER EMAIL" value={product.developerEmail} color="#a78bfa" mono={false} />
        {product.webhookUrl && <IDRow label="WEBHOOK URL" value={product.webhookUrl} color="#34d399" />}
      </div>

      {/* ── FILTRES ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <input
          placeholder="🔍 Clé, License ID ou email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ background: '#0d1117', border: '1px solid #1e293b', borderRadius: 8, padding: '8px 14px', color: '#e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', minWidth: 240 }}
        />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['ALL','FREE','PREMIUM','ENTERPRISE','LIFETIME'].map(t => (
            <button key={t} onClick={() => setFilterTier(t)}
              style={{ background: filterTier === t ? '#1e293b' : 'transparent', border: '1px solid #1e293b', color: filterTier === t ? '#e2e8f0' : '#475569', padding: '6px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 10, fontFamily: 'inherit' }}>
              {t === 'ALL' ? 'Tous tiers' : t}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['ALL','ACTIVE','EXPIRED','REVOKED','SUSPENDED'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              style={{ background: filterStatus === s ? '#1e293b' : 'transparent', border: '1px solid #1e293b', color: filterStatus === s ? '#e2e8f0' : '#475569', padding: '6px 10px', borderRadius: 6, cursor: 'pointer', fontSize: 10, fontFamily: 'inherit' }}>
              {s === 'ALL' ? 'Tous statuts' : s}
            </button>
          ))}
        </div>
      </div>

      <p style={{ color: '#4b5563', fontSize: 12, marginBottom: 16 }}>
        {filtered.length} licence{filtered.length !== 1 ? 's' : ''} sur {licenses.length} — cliquer sur une ligne pour voir ses IDs
      </p>

      {/* ── LISTE ── */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', color: '#4b5563', padding: 48, background: '#0d1117', borderRadius: 12, border: '1px solid #1e293b' }}>
          Aucune licence trouvée.
        </div>
      ) : (
        filtered.map(l => (
          <LicenseCard key={l.id} l={l} product={product} />
        ))
      )}
    </div>
  );
}
