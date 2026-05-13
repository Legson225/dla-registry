import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Common/Layout';
import api from '../services/api';

const STATUS_COLORS = { ACTIVE: '#10b981', INACTIVE: '#64748b', EXPIRED: '#ef4444', REVOKED: '#dc2626', SUSPENDED: '#f59e0b' };

export default function Licenses() {
  const { t } = useTranslation();
  const [licenses, setLicenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ productName: '', tier: 'FREE', maxActivations: 1 });
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState('');

  const load = () => {
    setLoading(true);
    api.get('/licenses')
      .then(r => setLicenses(r.data.data.licenses || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    setCreating(true);
    setMessage('');
    try {
      await api.post('/licenses', form);
      setMessage('✅ ' + t('licenses.create') + ' — OK');
      setShowCreate(false);
      setForm({ productName: '', tier: 'FREE', maxActivations: 1 });
      load();
    } catch (e) {
      setMessage('❌ ' + (e.response?.data?.error?.message || t('common.error')));
    } finally {
      setCreating(false);
      setTimeout(() => setMessage(''), 4000);
    }
  };

  const revoke = async (id) => {
    if (!window.confirm(t('licenses.revoke') + ' ?')) return;
    await api.post(`/licenses/${id}/revoke`);
    load();
  };

  const copyKey = (key) => {
    navigator.clipboard.writeText(key);
  };

  return (
    <Layout>
      <div style={{ padding: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1 style={{ color: 'white', fontSize: '28px', fontWeight: 'bold', margin: 0 }}>
            {t('licenses.title')}
          </h1>
          <button onClick={() => setShowCreate(!showCreate)}
            style={{ background: '#6366f1', color: 'white', border: 'none', borderRadius: '8px', padding: '10px 20px', cursor: 'pointer', fontWeight: '600' }}>
            + {t('licenses.create')}
          </button>
        </div>

        {message && (
          <div style={{ background: message.startsWith('✅') ? '#064e3b' : '#7f1d1d', color: 'white', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
            {message}
          </div>
        )}

        {showCreate && (
          <div style={{ background: '#1e293b', borderRadius: '12px', padding: '24px', marginBottom: '24px', border: '1px solid #334155' }}>
            <h3 style={{ color: 'white', margin: '0 0 16px' }}>{t('licenses.create')}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '13px' }}>{t('licenses.productName')}</label>
                <input value={form.productName} onChange={e => setForm({ ...form, productName: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', marginTop: '4px', boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '13px' }}>{t('licenses.tier')}</label>
                <select value={form.tier} onChange={e => setForm({ ...form, tier: e.target.value })}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', marginTop: '4px', boxSizing: 'border-box' }}>
                  <option value="FREE">{t('tiers.FREE')}</option>
                  <option value="PREMIUM">{t('tiers.PREMIUM')}</option>
                  <option value="ENTERPRISE">{t('tiers.ENTERPRISE')}</option>
                </select>
              </div>
              <div>
                <label style={{ color: '#94a3b8', fontSize: '13px' }}>{t('licenses.activations')}</label>
                <input type="number" min="1" value={form.maxActivations} onChange={e => setForm({ ...form, maxActivations: parseInt(e.target.value) })}
                  style={{ width: '100%', padding: '8px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '6px', color: 'white', marginTop: '4px', boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={create} disabled={creating || !form.productName}
                style={{ background: '#6366f1', color: 'white', border: 'none', borderRadius: '6px', padding: '8px 20px', cursor: creating ? 'not-allowed' : 'pointer', opacity: creating ? 0.7 : 1 }}>
                {creating ? t('common.loading') : t('licenses.create')}
              </button>
              <button onClick={() => setShowCreate(false)}
                style={{ background: '#334155', color: 'white', border: 'none', borderRadius: '6px', padding: '8px 20px', cursor: 'pointer' }}>
                {t('common.cancel')}
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <p style={{ color: '#64748b' }}>{t('common.loading')}</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {licenses.length === 0 ? (
              <div style={{ background: '#1e293b', borderRadius: '12px', padding: '48px', textAlign: 'center', color: '#64748b' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔑</div>
                <p>{t('licenses.noLicenses')} — {t('licenses.createFirst')}</p>
              </div>
            ) : licenses.map(l => (
              <div key={l.id} style={{ background: '#1e293b', borderRadius: '12px', padding: '20px', border: '1px solid #334155', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                    <span style={{ color: 'white', fontWeight: '600', fontSize: '16px' }}>{l.productName}</span>
                    <span style={{ background: STATUS_COLORS[l.status] + '33', color: STATUS_COLORS[l.status], padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>
                      {t(`licenses.${l.status?.toLowerCase()}`) || l.status}
                    </span>
                    <span style={{ background: '#6366f133', color: '#818cf8', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>
                      {t(`tiers.${l.tier}`)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <code style={{ color: '#94a3b8', fontSize: '13px', background: '#0f172a', padding: '4px 8px', borderRadius: '4px' }}>
                      {l.licenseKey}
                    </code>
                    <button onClick={() => copyKey(l.licenseKey)}
                      title={t('licenses.copy')}
                      style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '14px', padding: '2px 6px' }}>
                      📋
                    </button>
                  </div>
                  <div style={{ color: '#64748b', fontSize: '12px', marginTop: '6px' }}>
                    {t('licenses.activations')}: {l.currentActivations}/{l.maxActivations} ·{' '}
                    {new Date(l.createdAt).toLocaleDateString()} ·{' '}
                    {t('licenses.expires')}: {l.expiresAt ? new Date(l.expiresAt).toLocaleDateString() : t('licenses.never')}
                  </div>
                </div>
                {l.status === 'ACTIVE' && (
                  <button onClick={() => revoke(l.id)}
                    style={{ background: '#dc262633', color: '#f87171', border: '1px solid #dc2626', borderRadius: '6px', padding: '6px 14px', cursor: 'pointer', fontSize: '13px', flexShrink: 0 }}>
                    {t('licenses.revoke')}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
