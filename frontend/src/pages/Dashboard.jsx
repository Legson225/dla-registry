import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';
import Layout from '../components/Common/Layout';

const StatCard = ({ label, value, color, icon }) => (
  <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: `1px solid ${color}33` }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div>
        <p style={{ color: '#64748b', fontSize: '13px', margin: 0 }}>{label}</p>
        <p style={{ color: 'white', fontSize: '32px', fontWeight: 'bold', margin: '8px 0 0' }}>{value ?? '—'}</p>
      </div>
      <span style={{ fontSize: '32px' }}>{icon}</span>
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useSelector(s => s.auth);
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/analytics/dashboard')
      .then(r => setStats(r.data.data.stats))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <div style={{ padding: '32px' }}>
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ color: 'white', fontSize: '28px', fontWeight: 'bold', margin: 0 }}>
            {t('dashboard.welcome')}, {user?.firstName} 👋
          </h1>
          <p style={{ color: '#64748b', marginTop: '8px' }}>
            {t('dashboard.title')} · <span style={{ color: '#6366f1', fontWeight: '600' }}>{t(`tiers.${user?.tier}`)}</span>
          </p>
        </div>

        {loading ? (
          <p style={{ color: '#64748b' }}>{t('common.loading')}</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '32px' }}>
            <StatCard label={t('dashboard.totalLicenses')}   value={stats?.totalLicenses}     color="#6366f1" icon="🔑" />
            <StatCard label={t('dashboard.activeLicenses')}  value={stats?.activeLicenses}    color="#10b981" icon="✅" />
            <StatCard label={t('dashboard.validations')}     value={stats?.recentValidations} color="#f59e0b" icon="📊" />
            <StatCard label={t('dashboard.apiCalls')}        value={stats?.totalValidations}  color="#3b82f6" icon="🔢" />
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <Link to="/licenses" style={{ textDecoration: 'none' }}>
            <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155', cursor: 'pointer' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔑</div>
              <h3 style={{ color: 'white', margin: '0 0 8px' }}>{t('dashboard.createLicense')}</h3>
              <p style={{ color: '#64748b', margin: 0, fontSize: '14px' }}>{t('licenses.createFirst')}</p>
            </div>
          </Link>
          <Link to="/pricing" style={{ textDecoration: 'none' }}>
            <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155', cursor: 'pointer' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>💳</div>
              <h3 style={{ color: 'white', margin: '0 0 8px' }}>{t('pricing.premium')}</h3>
              <p style={{ color: '#64748b', margin: 0, fontSize: '14px' }}>{t('pricing.title')}</p>
            </div>
          </Link>
          <Link to="/chat" style={{ textDecoration: 'none' }}>
            <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', border: '1px solid #334155', cursor: 'pointer' }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>🤖</div>
              <h3 style={{ color: 'white', margin: '0 0 8px' }}>{t('chat.title')}</h3>
              <p style={{ color: '#64748b', margin: 0, fontSize: '14px' }}>{t('chat.greeting')}</p>
            </div>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
