import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../services/api';

const STATUS_COLOR = {
  ACTIVE:    { bg: '#0d2e1a', text: '#22c55e', dot: '#22c55e' },
  EXPIRED:   { bg: '#2e1a0d', text: '#f97316', dot: '#f97316' },
  REVOKED:   { bg: '#2e0d0d', text: '#ef4444', dot: '#ef4444' },
  SUSPENDED: { bg: '#2a2a0d', text: '#eab308', dot: '#eab308' },
  INACTIVE:  { bg: '#1a1a2e', text: '#6366f1', dot: '#6366f1' },
};

const TIER_COLOR = {
  FREE:       '#64748b',
  PREMIUM:    '#a855f7',
  ENTERPRISE: '#3b82f6',
  LIFETIME:   '#f59e0b',
};

export default function AppDetail() {
  const { productCode } = useParams();
  const navigate = useNavigate();
  const { token } = useSelector(s => s.auth);

  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [webhook, setWebhook]   = useState('');
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [search, setSearch]     = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  useEffect(() => {
    setLoading(true);
    api.get(`/apps/${productCode}`)
      .then(res => {
        setData(res.data.data);
        setWebhook(res.data.data.product.webhookUrl || '');
      })
      .catch(err => setError(err.response?.data?.message || 'Erreur de chargement'))
      .finally(() => setLoading(false));
  }, [productCode]);

  const handleSaveWebhook = async () => {
    setSaving(true);
    try {
      await api.patch(`/apps/${productCode}/webhook`, { webhookUrl: webhook });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      alert('Erreur lors de la sauvegarde du webhook.');
    } finally {
      setSaving(false);
    }
  };

  const filteredLicenses = data?.licenses?.filter(l => {
    const matchStatus = filterStatus === 'ALL' || l.status === filterStatus;
    const matchSearch =
      l.licenseKey.toLowerCase().includes(search.toLowerCase()) ||
      (l.user?.email || '').toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  }) || [];

  /* ─── LOADING ─── */
  if (loading) return (
    <div style={styles.centered}>
      <div style={styles.spinner} />
      <p style={{ color: '#6b7280', marginTop: 16, fontFamily: 'monospace' }}>
        Chargement de {productCode}…
      </p>
    </div>
  );

  /* ─── ERROR ─── */
  if (error) return (
    <div style={styles.centered}>
      <div style={{ fontSize: 48 }}>⚠️</div>
      <p style={{ color: '#ef4444', marginTop: 12 }}>{error}</p>
      <button onClick={() => navigate('/dashboard')} style={styles.backBtn}>
        ← Retour au dashboard
      </button>
    </div>
  );

  const { product, stats, licenses } = data;

  return (
    <div style={styles.page}>

      {/* ── HEADER ── */}
      <div style={styles.header}>
        <button onClick={() => navigate('/dashboard/apps')} style={styles.backBtn}>
          ← Mes applications
        </button>
        <div style={styles.headerMain}>
          <div style={styles.appIcon}>
            {product.productName?.[0]?.toUpperCase() || '?'}
          </div>
          <div>
            <h1 style={styles.title}>{product.productName}</h1>
            <div style={styles.productCodeBadge}>
              <span style={styles.codeLabel}>PRODUCT CODE</span>
              <code style={styles.codeValue}>{product.productCode}</code>
            </div>
          </div>
        </div>
        <div style={styles.devInfo}>
          <span style={{ color: '#9ca3af' }}>👤 {product.developerName}</span>
          <span style={{ color: '#6b7280', marginLeft: 16 }}>✉️ {product.developerEmail}</span>
        </div>
      </div>

      {/* ── STATS ── */}
      <div style={styles.statsGrid}>
        {[
          { label: 'Total',     value: stats.total,     color: '#e2e8f0' },
          { label: 'Actives',   value: stats.active,    color: '#22c55e' },
          { label: 'Expirées',  value: stats.expired,   color: '#f97316' },
          { label: 'Révoquées', value: stats.revoked,   color: '#ef4444' },
        ].map(s => (
          <div key={s.label} style={styles.statCard}>
            <span style={{ ...styles.statValue, color: s.color }}>{s.value}</span>
            <span style={styles.statLabel}>{s.label}</span>
          </div>
        ))}
      </div>

      {/* ── TIER REPARTITION ── */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Répartition par tier</h2>
        <div style={styles.tierRow}>
          {Object.entries(stats.byTier).map(([tier, count]) => (
            <div key={tier} style={styles.tierBadge}>
              <span style={{ ...styles.tierDot, background: TIER_COLOR[tier] }} />
              <span style={{ color: TIER_COLOR[tier], fontWeight: 700 }}>{tier}</span>
              <span style={{ color: '#9ca3af', marginLeft: 8 }}>{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── WEBHOOK ── */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>🔗 Webhook</h2>
        <p style={styles.webhookDesc}>
          URL appelée automatiquement lors de chaque validation ou changement de statut de licence.
        </p>
        <div style={styles.webhookRow}>
          <input
            style={styles.webhookInput}
            type="url"
            placeholder="https://votre-serveur.com/webhook/licences"
            value={webhook}
            onChange={e => setWebhook(e.target.value)}
          />
          <button
            style={{ ...styles.saveBtn, ...(saved ? styles.saveBtnSuccess : {}) }}
            onClick={handleSaveWebhook}
            disabled={saving}
          >
            {saving ? '…' : saved ? '✓ Sauvegardé' : 'Sauvegarder'}
          </button>
        </div>
        {product.webhookUrl && (
          <p style={{ color: '#6b7280', fontSize: 12, marginTop: 8 }}>
            URL actuelle : <code style={{ color: '#a78bfa' }}>{product.webhookUrl}</code>
          </p>
        )}
      </div>

      {/* ── LICENCES ── */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>📋 Licences associées</h2>

        {/* Filtres */}
        <div style={styles.filterRow}>
          <input
            style={styles.searchInput}
            placeholder="Rechercher par clé ou email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div style={styles.statusFilters}>
            {['ALL', 'ACTIVE', 'EXPIRED', 'REVOKED', 'SUSPENDED', 'INACTIVE'].map(s => (
              <button
                key={s}
                style={{
                  ...styles.filterBtn,
                  ...(filterStatus === s ? styles.filterBtnActive : {}),
                }}
                onClick={() => setFilterStatus(s)}
              >
                {s === 'ALL' ? 'Tout' : s}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                {['Clé de licence', 'Tier', 'Statut', 'Activations', 'Expiration', 'Utilisateur', 'Créée le'].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredLicenses.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ ...styles.td, textAlign: 'center', color: '#6b7280', padding: 32 }}>
                    Aucune licence trouvée.
                  </td>
                </tr>
              ) : filteredLicenses.map(l => {
                const sc = STATUS_COLOR[l.status] || STATUS_COLOR.INACTIVE;
                return (
                  <tr key={l.id} style={styles.tr}>
                    <td style={styles.td}>
                      <code style={styles.licenseKey}>{l.licenseKey}</code>
                    </td>
                    <td style={styles.td}>
                      <span style={{ color: TIER_COLOR[l.tier], fontWeight: 700, fontSize: 12 }}>
                        {l.tier}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <span style={{ ...styles.statusBadge, background: sc.bg, color: sc.text }}>
                        <span style={{ ...styles.statusDot, background: sc.dot }} />
                        {l.status}
                      </span>
                    </td>
                    <td style={{ ...styles.td, textAlign: 'center', color: '#9ca3af' }}>
                      {l.currentActivations}/{l.maxActivations}
                    </td>
                    <td style={styles.td}>
                      {l.expiresAt
                        ? <span style={{ color: new Date(l.expiresAt) < new Date() ? '#ef4444' : '#9ca3af' }}>
                            {new Date(l.expiresAt).toLocaleDateString('fr-FR')}
                          </span>
                        : <span style={{ color: '#4ade80', fontSize: 12 }}>∞ Permanent</span>
                      }
                    </td>
                    <td style={styles.td}>
                      {l.user
                        ? <div>
                            <div style={{ color: '#e2e8f0', fontSize: 13 }}>{l.user.name}</div>
                            <div style={{ color: '#6b7280', fontSize: 11 }}>{l.user.email}</div>
                          </div>
                        : <span style={{ color: '#4b5563' }}>—</span>
                      }
                    </td>
                    <td style={{ ...styles.td, color: '#6b7280', fontSize: 12 }}>
                      {new Date(l.createdAt).toLocaleDateString('fr-FR')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p style={{ color: '#4b5563', fontSize: 12, marginTop: 8 }}>
          {filteredLicenses.length} licence(s) affichée(s) sur {licenses.length} total
        </p>
      </div>
    </div>
  );
}

/* ─── STYLES ─── */
const styles = {
  page: {
    minHeight: '100vh',
    background: '#0a0a0f',
    color: '#e2e8f0',
    fontFamily: "'IBM Plex Mono', 'Fira Code', monospace",
    padding: '32px 24px',
    maxWidth: 1100,
    margin: '0 auto',
  },
  centered: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', minHeight: '60vh',
  },
  spinner: {
    width: 40, height: 40, border: '3px solid #1e293b',
    borderTop: '3px solid #6366f1', borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  header: {
    marginBottom: 32,
    paddingBottom: 24,
    borderBottom: '1px solid #1e293b',
  },
  headerMain: {
    display: 'flex', alignItems: 'center', gap: 20, margin: '16px 0',
  },
  appIcon: {
    width: 64, height: 64, borderRadius: 16,
    background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 28, fontWeight: 900, color: '#fff',
    boxShadow: '0 0 32px rgba(99,102,241,0.4)',
  },
  title: {
    margin: 0, fontSize: 28, fontWeight: 800,
    color: '#f1f5f9', letterSpacing: '-0.5px',
  },
  productCodeBadge: {
    display: 'inline-flex', alignItems: 'center', gap: 8,
    background: '#0f172a', border: '1px solid #1e293b',
    borderRadius: 6, padding: '4px 10px', marginTop: 6,
  },
  codeLabel: { fontSize: 10, color: '#475569', letterSpacing: 2 },
  codeValue: { fontSize: 13, color: '#818cf8', fontWeight: 700 },
  devInfo: { display: 'flex', alignItems: 'center', fontSize: 13, marginTop: 4 },
  backBtn: {
    background: 'transparent', border: '1px solid #1e293b',
    color: '#64748b', padding: '8px 14px', borderRadius: 8,
    cursor: 'pointer', fontSize: 13, fontFamily: 'inherit',
    transition: 'all 0.2s',
  },
  statsGrid: {
    display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32,
  },
  statCard: {
    background: '#0f172a', border: '1px solid #1e293b',
    borderRadius: 12, padding: '20px 24px',
    display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
  },
  statValue: { fontSize: 36, fontWeight: 900, lineHeight: 1 },
  statLabel: { fontSize: 12, color: '#475569', marginTop: 8, letterSpacing: 1 },
  section: {
    background: '#0d1117', border: '1px solid #1e293b',
    borderRadius: 14, padding: 24, marginBottom: 24,
  },
  sectionTitle: {
    margin: '0 0 16px 0', fontSize: 16, fontWeight: 700,
    color: '#94a3b8', letterSpacing: 1,
  },
  tierRow: { display: 'flex', gap: 16, flexWrap: 'wrap' },
  tierBadge: {
    display: 'flex', alignItems: 'center', gap: 6,
    background: '#0a0a0f', border: '1px solid #1e293b',
    borderRadius: 8, padding: '8px 14px', fontSize: 13,
  },
  tierDot: { width: 8, height: 8, borderRadius: '50%' },
  webhookDesc: { color: '#4b5563', fontSize: 13, marginBottom: 16, marginTop: -8 },
  webhookRow: { display: 'flex', gap: 10 },
  webhookInput: {
    flex: 1, background: '#0a0a0f', border: '1px solid #1e293b',
    borderRadius: 8, padding: '10px 14px', color: '#e2e8f0',
    fontSize: 13, fontFamily: 'inherit', outline: 'none',
  },
  saveBtn: {
    background: '#4f46e5', border: 'none', color: '#fff',
    padding: '10px 20px', borderRadius: 8, cursor: 'pointer',
    fontSize: 13, fontFamily: 'inherit', fontWeight: 700,
    transition: 'all 0.2s',
  },
  saveBtnSuccess: { background: '#16a34a' },
  filterRow: {
    display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center',
  },
  searchInput: {
    background: '#0a0a0f', border: '1px solid #1e293b',
    borderRadius: 8, padding: '8px 14px', color: '#e2e8f0',
    fontSize: 13, fontFamily: 'inherit', outline: 'none', minWidth: 260,
  },
  statusFilters: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  filterBtn: {
    background: 'transparent', border: '1px solid #1e293b',
    color: '#475569', padding: '6px 12px', borderRadius: 6,
    cursor: 'pointer', fontSize: 11, fontFamily: 'inherit',
    letterSpacing: 0.5,
  },
  filterBtnActive: {
    background: '#1e293b', color: '#e2e8f0', borderColor: '#475569',
  },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: {
    textAlign: 'left', padding: '10px 14px',
    color: '#475569', fontSize: 11, letterSpacing: 1,
    borderBottom: '1px solid #1e293b', whiteSpace: 'nowrap',
  },
  tr: { borderBottom: '1px solid #111827', transition: 'background 0.15s' },
  td: { padding: '12px 14px', verticalAlign: 'middle' },
  licenseKey: {
    color: '#818cf8', fontSize: 12, background: '#0f172a',
    padding: '3px 8px', borderRadius: 4, letterSpacing: 0.5,
  },
  statusBadge: {
    display: 'inline-flex', alignItems: 'center', gap: 5,
    padding: '4px 10px', borderRadius: 20, fontSize: 11,
    fontWeight: 700, letterSpacing: 0.5,
  },
  statusDot: { width: 6, height: 6, borderRadius: '50%' },
};
