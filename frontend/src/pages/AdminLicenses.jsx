// src/pages/admin/AdminLicenses.jsx — DLA Registry v2.2.9
// Gestion manuelle des licences — N'affecte PAS les Agents IA
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const STATUS_CONFIG = {
  ACTIVE:    { bg: '#0d2e1a', text: '#22c55e', dot: '#22c55e' },
  EXPIRED:   { bg: '#2e1a0d', text: '#f97316', dot: '#f97316' },
  REVOKED:   { bg: '#2e0d0d', text: '#ef4444', dot: '#ef4444' },
  SUSPENDED: { bg: '#2a2a0d', text: '#eab308', dot: '#eab308' },
  INACTIVE:  { bg: '#1a1a2e', text: '#6366f1', dot: '#6366f1' },
};

const TIER_COLOR = {
  FREE: '#64748b', PREMIUM: '#a855f7', ENTERPRISE: '#3b82f6', LIFETIME: '#f59e0b',
};

function StatusBadge({ status }) {
  const c = STATUS_CONFIG[status] || STATUS_CONFIG.INACTIVE;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700, background: c.bg, color: c.text }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: c.dot, flexShrink: 0 }} />
      {status}
    </span>
  );
}

function ActionMenu({ license, onAction }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const actions = [
    ...(license.status !== 'ACTIVE'    ? [{ key: 'ACTIVE',    label: `▶ ${t('admin.lic.activate')}`,  color: '#22c55e' }] : []),
    ...(license.status !== 'SUSPENDED' ? [{ key: 'SUSPENDED', label: `⏸ ${t('admin.lic.suspend')}`,   color: '#eab308' }] : []),
    ...(license.status !== 'REVOKED'   ? [{ key: 'REVOKED',   label: `🚫 ${t('admin.lic.revoke')}`,   color: '#ef4444' }] : []),
    ...(license.status !== 'INACTIVE'  ? [{ key: 'INACTIVE',  label: '⊘ Désactiver',                   color: '#6366f1' }] : []),
    // ── Tier LIFETIME (séparé des statuts) ─────────────────────────
    ...(license.tier !== 'LIFETIME'    ? [{ key: 'TIER_LIFETIME', label: '👑 Attribuer LIFETIME',       color: '#d4a017', isTier: true }] : []),
    ...(license.tier === 'LIFETIME'    ? [{ key: 'TIER_RESET',    label: '↩ Retirer LIFETIME → PREMIUM', color: '#94a3b8', isTier: true }] : []),
  ];

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{ background: '#1e293b', border: '1px solid #334155', color: '#94a3b8', padding: '6px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontFamily: 'inherit' }}
      >
        ⚡ {t('admin.lic.actions')} ▾
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 9 }} />
          <div style={{ position: 'absolute', right: 0, top: '100%', marginTop: 4, background: '#1e293b', border: '1px solid #334155', borderRadius: 8, padding: '4px', zIndex: 10, minWidth: 180, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
            {actions.map(a => (
              <button
                key={a.key}
                onClick={() => { setOpen(false); onAction(license, a.key); }}
                style={{ display: 'block', width: '100%', textAlign: 'left', background: 'transparent', border: 'none', color: a.color, padding: '9px 14px', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit', borderRadius: 6 }}
                onMouseEnter={e => e.currentTarget.style.background = '#334155'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                {a.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminLicenses() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [licenses, setLicenses]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterTier, setFilterTier]     = useState('ALL');
  const [message, setMessage]     = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [processing, setProcessing] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    // Charge TOUTES les licences (endpoint admin)
    api.get('/admin/licenses?limit=500')
      .then(r => setLicenses(r.data?.data?.licenses || r.data?.data || []))
      .catch(() => {
        // Fallback : essayer l'endpoint standard
        api.get('/licenses?limit=500')
          .then(r => setLicenses(r.data?.data?.licenses || []))
          .catch(() => setLicenses([]));
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const showMsg = (ok, text) => {
    setMessage({ ok, text });
    setTimeout(() => setMessage(null), 5000);
  };

  const handleAction = (license, actionKey) => {
    if (actionKey === 'TIER_LIFETIME' || actionKey === 'TIER_RESET') {
      setConfirmDialog({ license, newStatus: actionKey, isTier: true });
    } else {
      setConfirmDialog({ license, newStatus: actionKey, isTier: false });
    }
  };

  const executeAction = async () => {
    if (!confirmDialog) return;
    setProcessing(true);
    const { license, newStatus, isTier } = confirmDialog;
    setConfirmDialog(null);

    try {
      if (isTier) {
        // Changement de tier LIFETIME (n'affecte pas les Agents IA)
        const newTier = newStatus === 'TIER_LIFETIME' ? 'LIFETIME' : 'PREMIUM';
        await api.patch(`/admin/licenses/${license.id}/tier`, { tier: newTier });
        showMsg(true, `👑 Tier mis à jour → ${newTier}`);
      } else if (newStatus === 'REVOKED') {
        await api.post(`/licenses/${license.id}/revoke`);
        showMsg(true, t('admin.lic.success'));
      } else {
        await api.patch(`/admin/licenses/${license.id}/status`, { status: newStatus });
        showMsg(true, t('admin.lic.success'));
      }
      load();
    } catch (e) {
      showMsg(false, '❌ ' + (e.response?.data?.error?.message || t('common.error')));
    } finally {
      setProcessing(false);
    }
  };

  // Filtrage local
  const filtered = licenses.filter(l => {
    if (filterStatus !== 'ALL' && l.status !== filterStatus) return false;
    if (filterTier   !== 'ALL' && l.tier   !== filterTier)   return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (l.licenseKey || '').toLowerCase().includes(q) ||
      (l.productName || '').toLowerCase().includes(q) ||
      (l.user?.email || '').toLowerCase().includes(q)
    );
  });

  const STATUSES = ['ALL', 'ACTIVE', 'SUSPENDED', 'EXPIRED', 'REVOKED', 'INACTIVE'];
  const TIERS    = ['ALL', 'FREE', 'PREMIUM', 'ENTERPRISE', 'LIFETIME'];

  return (
    <div style={{ background: '#020818', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif", color: 'white' }}>

      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg,#041230,#0a0f1e)', borderBottom: '1px solid #1e3a5f', padding: '0 32px' }}>
        <div style={{ maxWidth: 1300, margin: '0 auto', height: 60, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => navigate('/admin')} style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 22, padding: '0 6px 0 0' }}>←</button>
          <span style={{ color: '#d4a017', fontWeight: 800, fontSize: 16 }}>🏛 DLA Registry</span>
          <span style={{ color: '#334155' }}>·</span>
          <span style={{ color: '#64748b', fontSize: 13 }}>{t('admin.title')}</span>
          <span style={{ color: '#334155' }}>·</span>
          <span style={{ color: '#94a3b8', fontSize: 13 }}>🔑 {t('admin.lic.title')}</span>
        </div>
      </div>

      <div style={{ maxWidth: 1300, margin: '0 auto', padding: '28px 32px' }}>

        {/* Titre + alerte IA */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ color: 'white', fontSize: 22, margin: '0 0 6px', fontWeight: 800 }}>
            🔑 {t('admin.lic.title')}
          </h1>
          <p style={{ color: '#475569', fontSize: 13, margin: 0 }}>{t('admin.lic.subtitle')}</p>
        </div>

        {/* Avertissement agents IA */}
        <div style={{ background: '#064e3b22', border: '1px solid #065f4644', borderRadius: 10, padding: '12px 18px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 20 }}>🤖</span>
          <p style={{ color: '#34d399', fontSize: 13, margin: 0 }}>
            <strong>{t('admin.lic.warningAI')}</strong>
          </p>
        </div>

        {/* Message retour */}
        {message && (
          <div style={{ background: message.ok ? '#064e3b' : '#7f1d1d', color: 'white', padding: '12px 18px', borderRadius: 8, marginBottom: 20, fontSize: 13 }}>
            {message.text}
          </div>
        )}

        {/* Filtres */}
        <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: '16px 20px', marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              placeholder={`🔍 ${t('admin.lic.search')}`}
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ background: '#020818', border: '1px solid #1e293b', borderRadius: 8, padding: '9px 14px', color: '#e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', minWidth: 280, flex: 1 }}
            />
          </div>

          {/* Filtres statut */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
            {STATUSES.map(s => (
              <button
                key={s}
                onClick={() => setFilterStatus(s)}
                style={{
                  background: filterStatus === s ? (STATUS_CONFIG[s]?.bg || '#1e293b') : 'transparent',
                  border: `1px solid ${filterStatus === s ? (STATUS_CONFIG[s]?.text || '#475569') : '#1e293b'}`,
                  color: filterStatus === s ? (STATUS_CONFIG[s]?.text || 'white') : '#475569',
                  padding: '5px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontFamily: 'inherit',
                }}
              >
                {s === 'ALL' ? t('admin.lic.allStatus') : s}
              </button>
            ))}
            <span style={{ color: '#334155', padding: '5px 4px' }}>·</span>
            {TIERS.map(tier => (
              <button
                key={tier}
                onClick={() => setFilterTier(tier)}
                style={{
                  background: filterTier === tier ? '#1e293b' : 'transparent',
                  border: `1px solid ${filterTier === tier ? (TIER_COLOR[tier] || '#475569') : '#1e293b'}`,
                  color: filterTier === tier ? (TIER_COLOR[tier] || 'white') : '#475569',
                  padding: '5px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontFamily: 'inherit',
                }}
              >
                {tier === 'ALL' ? t('admin.lic.allTiers') : tier}
              </button>
            ))}
          </div>
        </div>

        {/* Compteur */}
        <p style={{ color: '#475569', fontSize: 12, marginBottom: 12 }}>
          {filtered.length} {t('admin.lic.total')} ({licenses.length} total)
          {processing && <span style={{ color: '#6366f1', marginLeft: 12 }}>⏳ {t('common.loading')}</span>}
        </p>

        {/* Table */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 48, color: '#475569' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>⏳</div>
            {t('admin.loading')}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 48, background: '#0f172a', borderRadius: 12, border: '1px solid #1e293b', color: '#475569' }}>
            {t('admin.lic.noResults')}
          </div>
        ) : (
          <div style={{ background: '#0d1117', border: '1px solid #1e293b', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #1e293b' }}>
                    {[
                      t('admin.lic.licenseKey'),
                      t('admin.lic.product'),
                      t('admin.lic.user'),
                      t('admin.lic.tier'),
                      t('admin.lic.status'),
                      t('admin.lic.activations'),
                      t('admin.lic.expires'),
                      t('admin.lic.created'),
                      t('admin.lic.actions'),
                    ].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '12px 14px', color: '#475569', fontSize: 11, letterSpacing: 1, whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((l, idx) => (
                    <tr
                      key={l.id}
                      style={{ borderBottom: '1px solid #111827', background: idx % 2 === 0 ? 'transparent' : '#0a0e1a' }}
                      onMouseEnter={e => e.currentTarget.style.background = '#0f172a'}
                      onMouseLeave={e => e.currentTarget.style.background = idx % 2 === 0 ? 'transparent' : '#0a0e1a'}
                    >
                      <td style={{ padding: '12px 14px' }}>
                        <code style={{ color: '#818cf8', fontSize: 12, background: '#0f172a', padding: '3px 8px', borderRadius: 4 }}>
                          {l.licenseKey?.slice(0, 24)}…
                        </code>
                      </td>
                      <td style={{ padding: '12px 14px', color: '#e2e8f0', fontSize: 13 }}>
                        {l.productName || '—'}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        {l.user ? (
                          <div>
                            <div style={{ color: '#e2e8f0', fontSize: 13 }}>{l.user.name || `${l.user.firstName} ${l.user.lastName}`}</div>
                            <div style={{ color: '#475569', fontSize: 11 }}>{l.user.email}</div>
                          </div>
                        ) : <span style={{ color: '#334155' }}>—</span>}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ color: TIER_COLOR[l.tier] || '#64748b', fontWeight: 700, fontSize: 12 }}>
                          {l.tier}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <StatusBadge status={l.status} />
                      </td>
                      <td style={{ padding: '12px 14px', textAlign: 'center', color: '#94a3b8' }}>
                        {l.currentActivations}/{l.maxActivations}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        {l.expiresAt
                          ? <span style={{ color: new Date(l.expiresAt) < new Date() ? '#ef4444' : '#94a3b8', fontSize: 12 }}>
                              {new Date(l.expiresAt).toLocaleDateString('fr-FR')}
                            </span>
                          : <span style={{ color: '#4ade80', fontSize: 12 }}>{t('common.permanent')}</span>
                        }
                      </td>
                      <td style={{ padding: '12px 14px', color: '#475569', fontSize: 12 }}>
                        {new Date(l.createdAt).toLocaleDateString('fr-FR')}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <ActionMenu license={l} onAction={handleAction} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Dialog de confirmation */}
      {confirmDialog && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 14, padding: 32, maxWidth: 440, width: '90%' }}>
            <h3 style={{ color: 'white', margin: '0 0 12px', fontSize: 17 }}>
              {confirmDialog.isTier
                ? `👑 Changement de tier`
                : confirmDialog.newStatus === 'REVOKED'
                  ? `🚫 ${t('admin.lic.confirmRevoke')}`
                  : `⚡ ${t('admin.lic.confirmChange')}`}
            </h3>
            <div style={{ background: '#0f172a', borderRadius: 8, padding: '12px 16px', marginBottom: 20 }}>
              <code style={{ color: '#818cf8', fontSize: 12 }}>{confirmDialog.license.licenseKey}</code>
              {confirmDialog.isTier ? (
                <div style={{ marginTop: 8, display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={{ color: TIER_COLOR[confirmDialog.license.tier] || '#64748b', fontWeight: 700, fontSize: 13 }}>
                    {confirmDialog.license.tier}
                  </span>
                  <span style={{ color: '#475569' }}>→</span>
                  <span style={{ color: confirmDialog.newStatus === 'TIER_LIFETIME' ? '#d4a017' : '#a855f7', fontWeight: 700, fontSize: 13 }}>
                    {confirmDialog.newStatus === 'TIER_LIFETIME' ? '👑 LIFETIME' : 'PREMIUM'}
                  </span>
                </div>
              ) : (
                <div style={{ marginTop: 8, display: 'flex', gap: 10, alignItems: 'center' }}>
                  <StatusBadge status={confirmDialog.license.status} />
                  <span style={{ color: '#475569' }}>→</span>
                  <StatusBadge status={confirmDialog.newStatus} />
                </div>
              )}
            </div>
            <div style={{ background: '#064e3b22', border: '1px solid #065f4644', borderRadius: 8, padding: '10px 14px', marginBottom: 20 }}>
              <p style={{ color: '#34d399', fontSize: 12, margin: 0 }}>🤖 {t('admin.lic.warningAI')}</p>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setConfirmDialog(null)}
                style={{ background: '#334155', color: 'white', border: 'none', borderRadius: 8, padding: '9px 20px', cursor: 'pointer', fontSize: 14, fontFamily: 'inherit' }}>
                {t('common.cancel')}
              </button>
              <button onClick={executeAction}
                style={{ background: confirmDialog.isTier
                  ? (confirmDialog.newStatus === 'TIER_LIFETIME' ? '#d4a017' : '#6366f1')
                  : (confirmDialog.newStatus === 'REVOKED' ? '#ef4444' : '#6366f1'),
                  color: 'white', border: 'none', borderRadius: 8, padding: '9px 20px', cursor: 'pointer', fontSize: 14, fontWeight: 700, fontFamily: 'inherit' }}>
                {t('common.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
