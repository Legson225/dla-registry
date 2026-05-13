// src/pages/AppsList.jsx — DLA Registry v2.2.9
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const TIER_COLOR = {
  FREE:       '#64748b',
  PREMIUM:    '#a855f7',
  ENTERPRISE: '#3b82f6',
  LIFETIME:   '#f59e0b',
};

export default function AppsList() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [apps, setApps]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);
  const [search, setSearch]   = useState('');

  useEffect(() => {
    api.get('/apps')
      .then(res => setApps(res.data.data))
      .catch(err => setError(err.response?.data?.message || t('common.error')))
      .finally(() => setLoading(false));
  }, []);

  const filtered = apps.filter(a =>
    (a.productCode || '').toLowerCase().includes(search.toLowerCase()) ||
    (a.productName || '').toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <div style={styles.centered}>
      <div style={styles.spinner} />
      <p style={{ color: '#6b7280', marginTop: 16, fontFamily: 'monospace' }}>
        {t('apps.loading')}
      </p>
    </div>
  );

  if (error) return (
    <div style={styles.centered}>
      <p style={{ color: '#ef4444', fontSize: '15px' }}>{error}</p>
    </div>
  );

  return (
    <div style={styles.page}>
      {/* HEADER */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>{t('apps.title')}</h1>
          <p style={styles.subtitle}>
            {apps.length} {t('apps.subtitle')}
          </p>
        </div>
        <input
          style={styles.searchInput}
          placeholder={`🔍 ${t('apps.search')}`}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* GRID */}
      {filtered.length === 0 ? (
        <div style={styles.empty}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📦</div>
          <p style={{ color: '#4b5563', fontSize: '15px' }}>{t('apps.empty')}</p>
        </div>
      ) : (
        <div style={styles.grid}>
          {filtered.map(app => (
            <div
              key={app.productCode}
              style={styles.card}
              onClick={() => navigate(`/dashboard/apps/${app.productCode}`)}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#4f46e5'}
              onMouseLeave={e => e.currentTarget.style.borderColor = '#1e293b'}
            >
              {/* Card Header */}
              <div style={styles.cardHeader}>
                <div style={styles.appIcon}>
                  {app.productName?.[0]?.toUpperCase() || '?'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 style={styles.appName}>{app.productName}</h3>
                  <code style={styles.productCode}>{app.productCode}</code>
                </div>
                <span style={styles.arrowBtn}>→</span>
              </div>

              {/* Stats */}
              <div style={styles.statsRow}>
                <div style={styles.statItem}>
                  <span style={{ color: '#e2e8f0', fontWeight: 700 }}>{app.stats.total}</span>
                  <span style={{ color: '#475569', fontSize: 11 }}>{t('apps.total')}</span>
                </div>
                <div style={styles.statItem}>
                  <span style={{ color: '#22c55e', fontWeight: 700 }}>{app.stats.active}</span>
                  <span style={{ color: '#475569', fontSize: 11 }}>{t('apps.active')}</span>
                </div>
                <div style={styles.statItem}>
                  <span style={{ color: '#f97316', fontWeight: 700 }}>{app.stats.expired}</span>
                  <span style={{ color: '#475569', fontSize: 11 }}>{t('apps.expired')}</span>
                </div>
                <div style={styles.statItem}>
                  <span style={{ color: '#ef4444', fontWeight: 700 }}>{app.stats.revoked}</span>
                  <span style={{ color: '#475569', fontSize: 11 }}>{t('apps.revoked')}</span>
                </div>
              </div>

              {/* Footer */}
              <div style={styles.cardFooter}>
                <span style={{ color: '#4b5563', fontSize: 11 }}>
                  👤 {app.developerName}
                </span>
                <button
                  style={styles.idsBtn}
                  onClick={e => {
                    e.stopPropagation();
                    navigate(`/dashboard/apps/${app.productCode}/ids`);
                  }}
                >
                  🪪 {t('apps.viewIds')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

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
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center', minHeight: '60vh',
  },
  spinner: {
    width: 40, height: 40,
    border: '3px solid #1e293b',
    borderTop: '3px solid #6366f1',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  header: {
    display: 'flex', alignItems: 'flex-start',
    justifyContent: 'space-between', flexWrap: 'wrap',
    gap: 16, marginBottom: 32,
    paddingBottom: 24, borderBottom: '1px solid #1e293b',
  },
  title: {
    margin: 0, fontSize: 28, fontWeight: 800,
    color: '#f1f5f9', letterSpacing: '-0.5px',
  },
  subtitle: { color: '#475569', fontSize: 13, marginTop: 4 },
  searchInput: {
    background: '#0d1117', border: '1px solid #1e293b',
    borderRadius: 10, padding: '10px 16px',
    color: '#e2e8f0', fontSize: 13,
    fontFamily: 'inherit', outline: 'none', minWidth: 280,
  },
  empty: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', padding: 64,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
    gap: 20,
  },
  card: {
    background: '#0d1117', border: '1px solid #1e293b',
    borderRadius: 16, padding: 20, cursor: 'pointer',
    transition: 'border-color 0.2s',
  },
  cardHeader: {
    display: 'flex', alignItems: 'center',
    gap: 14, marginBottom: 20,
  },
  appIcon: {
    width: 48, height: 48, borderRadius: 12, flexShrink: 0,
    background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
    display: 'flex', alignItems: 'center',
    justifyContent: 'center', fontSize: 22,
    fontWeight: 900, color: '#fff',
  },
  appName: {
    margin: 0, fontSize: 15, fontWeight: 700,
    color: '#f1f5f9', whiteSpace: 'nowrap',
    overflow: 'hidden', textOverflow: 'ellipsis',
  },
  productCode: {
    fontSize: 11, color: '#818cf8',
    background: '#0f172a', padding: '2px 7px',
    borderRadius: 4, marginTop: 4, display: 'inline-block',
  },
  arrowBtn: {
    color: '#4b5563', fontSize: 18, flexShrink: 0,
  },
  statsRow: {
    display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 8, marginBottom: 16,
  },
  statItem: {
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: 4,
    background: '#0a0a0f', borderRadius: 8, padding: '10px 0',
  },
  cardFooter: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between',
    borderTop: '1px solid #111827', paddingTop: 14,
  },
  idsBtn: {
    background: '#0f172a', border: '1px solid #1e293b',
    color: '#818cf8', padding: '6px 12px',
    borderRadius: 8, cursor: 'pointer',
    fontSize: 12, fontFamily: 'inherit',
    transition: 'all 0.2s',
  },
};
