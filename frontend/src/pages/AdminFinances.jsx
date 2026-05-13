// src/pages/admin/AdminFinances.jsx — DLA Registry v2.2.9
// Suivi des finances, abonnements et remboursements — N'affecte PAS les Agents IA
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const TIER_COLOR = { FREE: '#64748b', PREMIUM: '#6366f1', ENTERPRISE: '#f59e0b', LIFETIME: '#d4a017' };
const STATUS_COLOR = {
  active:    { bg: '#0d2e1a', text: '#22c55e' },
  canceled:  { bg: '#2e0d0d', text: '#ef4444' },
  past_due:  { bg: '#2a2a0d', text: '#eab308' },
  succeeded: { bg: '#0d2e1a', text: '#22c55e' },
  failed:    { bg: '#2e0d0d', text: '#ef4444' },
  refunded:  { bg: '#1a1a2e', text: '#6366f1' },
};

function StatCard({ icon, label, value, color, sub }) {
  return (
    <div style={{ background: '#0f172a', border: `1px solid ${color}22`, borderRadius: 12, padding: '20px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <span style={{ fontSize: 24 }}>{icon}</span>
        <span style={{ color, fontWeight: 800, fontSize: 28 }}>{value}</span>
      </div>
      <p style={{ color: '#64748b', fontSize: 12, margin: 0, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
      {sub && <p style={{ color: '#475569', fontSize: 11, margin: '4px 0 0' }}>{sub}</p>}
    </div>
  );
}

function StatusBadge({ status }) {
  const c = STATUS_COLOR[status?.toLowerCase()] || { bg: '#1e293b', text: '#94a3b8' };
  return (
    <span style={{ background: c.bg, color: c.text, padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 700 }}>
      {status}
    </span>
  );
}

function SectionHeader({ icon, title, sub }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <h3 style={{ color: 'white', fontSize: 16, margin: '0 0 4px', fontWeight: 700 }}>{icon} {title}</h3>
      {sub && <p style={{ color: '#475569', fontSize: 12, margin: 0 }}>{sub}</p>}
    </div>
  );
}

export default function AdminFinances() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [stats, setStats]       = useState(null);
  const [subscriptions, setSubs]= useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [filterPlan, setFilterPlan] = useState('ALL');
  const [message, setMessage]   = useState(null);

  // Remboursement
  const [refundForm, setRefundForm] = useState({ paymentId: '', reason: '', amount: '', gateway: 'stripe' });
  const [refunding, setRefunding]   = useState(false);

  const showMsg = (ok, text) => {
    setMessage({ ok, text });
    setTimeout(() => setMessage(null), 5000);
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Stats globales
        const [usersRes, licensesRes] = await Promise.all([
          api.get('/admin/users?limit=1').catch(() => null),
          api.get('/admin/licenses?limit=1').catch(() => null),
        ]);

        // Calcul MRR estimé selon les plans (à adapter selon votre API)
        const totalUsers = usersRes?.data?.data?.total || 0;
        setStats({
          totalUsers,
          totalLicenses: licensesRes?.data?.data?.total || 0,
          // Ces valeurs seront remplacées par votre endpoint /admin/stats quand disponible
          mrrEstimate: null,
          totalRevenue: null,
          activeSubs: null,
          refundsThisMonth: null,
        });

        // Tentative de chargement des abonnements
        const subsRes = await api.get('/admin/subscriptions?limit=100').catch(() => null);
        if (subsRes?.data?.data) {
          setSubs(Array.isArray(subsRes.data.data) ? subsRes.data.data : subsRes.data.data.subscriptions || []);
        }

        // Tentative de chargement des paiements
        const payRes = await api.get('/admin/payments?limit=50').catch(() => null);
        if (payRes?.data?.data) {
          setPayments(Array.isArray(payRes.data.data) ? payRes.data.data : payRes.data.data.payments || []);
        }
      } catch (_) {}
      setLoading(false);
    };
    loadData();
  }, []);

  const processRefund = async () => {
    if (!refundForm.paymentId) return;
    setRefunding(true);
    try {
      const endpoint = refundForm.gateway === 'kkiapay'
        ? '/admin/refunds/kkiapay'
        : '/admin/refunds';
      await api.post(endpoint, {
        paymentId: refundForm.paymentId,
        reason:    refundForm.reason || "Remboursement demandé par l'administrateur",
        // Stripe : centimes €  |  KKiaPay : FCFA entiers
        amount: refundForm.amount
          ? refundForm.gateway === 'kkiapay'
            ? parseInt(refundForm.amount, 10)
            : parseFloat(refundForm.amount) * 100
          : undefined,
        gateway: refundForm.gateway,
      });
      showMsg(true, t('admin.fin.refundSuccess'));
      setRefundForm({ paymentId: '', reason: '', amount: '', gateway: refundForm.gateway });
    } catch (e) {
      showMsg(false, t('admin.fin.refundError') + ' — ' + (e.response?.data?.error?.message || t('common.error')));
    } finally {
      setRefunding(false);
    }
  };

  const TABS = [
    { key: 'overview',  icon: '📊', label: 'Vue d\'ensemble' },
    { key: 'subs',      icon: '🔄', label: t('admin.fin.subscriptions') },
    { key: 'payments',  icon: '💳', label: t('admin.fin.payments') },
    { key: 'refunds',   icon: '↩️', label: t('admin.fin.refundSection') },
  ];

  const filteredSubs = subscriptions.filter(s =>
    filterPlan === 'ALL' || s.plan === filterPlan || s.tier === filterPlan
  );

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
          <span style={{ color: '#94a3b8', fontSize: 13 }}>💰 {t('admin.fin.title')}</span>
        </div>
      </div>

      <div style={{ maxWidth: 1300, margin: '0 auto', padding: '28px 32px' }}>

        {/* Titre */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ color: 'white', fontSize: 22, margin: '0 0 6px', fontWeight: 800 }}>
            💰 {t('admin.fin.title')}
          </h1>
          <p style={{ color: '#475569', fontSize: 13, margin: 0 }}>{t('admin.fin.subtitle')}</p>
        </div>

        {/* Avertissement agents IA */}
        <div style={{ background: '#064e3b22', border: '1px solid #065f4644', borderRadius: 10, padding: '12px 18px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 20 }}>🤖</span>
          <p style={{ color: '#34d399', fontSize: 13, margin: 0 }}><strong>{t('admin.fin.warningAI')}</strong></p>
        </div>

        {/* Message */}
        {message && (
          <div style={{ background: message.ok ? '#064e3b' : '#7f1d1d', color: 'white', padding: '12px 18px', borderRadius: 8, marginBottom: 20, fontSize: 13 }}>
            {message.text}
          </div>
        )}

        {/* Statistiques */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 48, color: '#475569' }}>⏳ {t('admin.loading')}</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 28 }}>
            <StatCard icon="💵" label={t('admin.fin.mrr')}         value={stats?.mrrEstimate  != null ? `${stats.mrrEstimate}€`  : '—'} color="#10b981" sub="Mensuel Récurrent" />
            <StatCard icon="💰" label={t('admin.fin.totalRevenue')} value={stats?.totalRevenue != null ? `${stats.totalRevenue}€` : '—'} color="#6366f1" />
            <StatCard icon="🔄" label={t('admin.fin.activeSubs')}   value={stats?.activeSubs   != null ? stats.activeSubs         : subscriptions.filter(s=>s.status==='active').length || '—'} color="#f59e0b" />
            <StatCard icon="↩️" label={t('admin.fin.refunds')}      value={stats?.refundsThisMonth != null ? stats.refundsThisMonth : '—'} color="#ef4444" sub="Ce mois" />
          </div>
        )}

        {/* Note si API finance non disponible */}
        {!loading && stats?.mrrEstimate == null && (
          <div style={{ background: '#78350f22', border: '1px solid #f59e0b33', borderRadius: 10, padding: '14px 18px', marginBottom: 24 }}>
            <p style={{ color: '#fbbf24', fontSize: 13, margin: 0 }}>
              ⚠️ L'endpoint <code style={{ color: '#fcd34d' }}>/admin/stats</code> n'est pas encore disponible. Les statistiques financières complètes s'afficheront lorsque cet endpoint sera implémenté dans le backend.
            </p>
          </div>
        )}

        {/* Onglets */}
        <div style={{ display: 'flex', gap: 4, background: '#0f172a', borderRadius: 10, padding: 4, width: 'fit-content', marginBottom: 24 }}>
          {TABS.map(tab => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              style={{ padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, background: activeTab === tab.key ? '#1e293b' : 'transparent', color: activeTab === tab.key ? 'white' : '#64748b', transition: 'all 0.15s', fontFamily: 'inherit' }}>
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* Vue d'ensemble */}
        {activeTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
            <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
              <SectionHeader icon="📈" title="Répartition par plan" sub="Abonnements actifs" />
              {['FREE', 'PREMIUM', 'ENTERPRISE', 'LIFETIME'].map(tier => {
                const count = subscriptions.filter(s => (s.plan || s.tier) === tier).length;
                return (
                  <div key={tier} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                    <span style={{ color: TIER_COLOR[tier], fontWeight: 700, fontSize: 13, minWidth: 90 }}>{tier}</span>
                    <div style={{ flex: 1, background: '#1e293b', borderRadius: 4, height: 8, overflow: 'hidden' }}>
                      <div style={{ height: '100%', background: TIER_COLOR[tier], borderRadius: 4, width: subscriptions.length > 0 ? `${(count / subscriptions.length) * 100}%` : '0%', transition: 'width 0.5s' }} />
                    </div>
                    <span style={{ color: '#94a3b8', fontSize: 12, minWidth: 24, textAlign: 'right' }}>{count}</span>
                  </div>
                );
              })}
              {subscriptions.length === 0 && <p style={{ color: '#475569', fontSize: 13, margin: '16px 0 0' }}>{t('admin.fin.noData')}</p>}
            </div>

            <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
              <SectionHeader icon="💳" title={t('admin.fin.payments')} sub="5 derniers paiements" />
              {payments.slice(0, 5).length === 0 ? (
                <p style={{ color: '#475569', fontSize: 13 }}>{t('admin.fin.noData')}</p>
              ) : payments.slice(0, 5).map((p, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #1e293b' }}>
                  <div>
                    <p style={{ color: '#e2e8f0', fontSize: 13, margin: 0 }}>{p.user?.email || p.email || '—'}</p>
                    <p style={{ color: '#475569', fontSize: 11, margin: '2px 0 0' }}>{p.id}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ color: '#10b981', fontWeight: 700, fontSize: 14, margin: 0 }}>
                      {p.amount != null ? `${(p.amount / 100).toFixed(2)}€` : '—'}
                    </p>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Abonnements */}
        {activeTab === 'subs' && (
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
            <SectionHeader icon="🔄" title={t('admin.fin.subscriptions')} sub={`${filteredSubs.length} abonnement(s)`} />

            <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
              {['ALL', 'FREE', 'PREMIUM', 'ENTERPRISE', 'LIFETIME'].map(p => (
                <button key={p} onClick={() => setFilterPlan(p)}
                  style={{ background: filterPlan === p ? '#1e293b' : 'transparent', border: `1px solid ${filterPlan === p ? (TIER_COLOR[p] || '#475569') : '#1e293b'}`, color: filterPlan === p ? (TIER_COLOR[p] || 'white') : '#475569', padding: '5px 12px', borderRadius: 6, cursor: 'pointer', fontSize: 12, fontFamily: 'inherit' }}>
                  {p === 'ALL' ? t('admin.fin.allPlans') : p}
                </button>
              ))}
            </div>

            {filteredSubs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#475569' }}>
                {t('admin.fin.noData')}
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #1e293b' }}>
                      {[t('admin.fin.email'), t('admin.fin.plan'), t('admin.fin.amount'), t('admin.fin.status'), t('admin.fin.date')].map(h => (
                        <th key={h} style={{ textAlign: 'left', padding: '10px 14px', color: '#475569', fontSize: 11, letterSpacing: 1 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubs.map((s, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #111827' }}>
                        <td style={{ padding: '12px 14px', color: '#e2e8f0' }}>{s.user?.email || s.email || '—'}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{ color: TIER_COLOR[s.plan || s.tier] || '#64748b', fontWeight: 700, fontSize: 12 }}>{s.plan || s.tier}</span>
                        </td>
                        <td style={{ padding: '12px 14px', color: '#10b981', fontWeight: 700 }}>
                          {s.amount != null ? `${(s.amount / 100).toFixed(2)}€` : '—'}
                        </td>
                        <td style={{ padding: '12px 14px' }}><StatusBadge status={s.status} /></td>
                        <td style={{ padding: '12px 14px', color: '#475569', fontSize: 12 }}>
                          {s.createdAt ? new Date(s.createdAt).toLocaleDateString('fr-FR') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Paiements */}
        {activeTab === 'payments' && (
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
            <SectionHeader icon="💳" title={t('admin.fin.payments')} sub={`${payments.length} paiement(s)`} />
            {payments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#475569' }}>{t('admin.fin.noData')}</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #1e293b' }}>
                      {['ID Stripe', t('admin.fin.email'), t('admin.fin.plan'), t('admin.fin.amount'), t('admin.fin.status'), t('admin.fin.date')].map(h => (
                        <th key={h} style={{ textAlign: 'left', padding: '10px 14px', color: '#475569', fontSize: 11, letterSpacing: 1 }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #111827' }}>
                        <td style={{ padding: '12px 14px' }}>
                          <code style={{ color: '#818cf8', fontSize: 11 }}>{p.id || '—'}</code>
                        </td>
                        <td style={{ padding: '12px 14px', color: '#e2e8f0' }}>{p.user?.email || p.email || '—'}</td>
                        <td style={{ padding: '12px 14px' }}>
                          <span style={{ color: TIER_COLOR[p.plan] || '#64748b', fontWeight: 700, fontSize: 12 }}>{p.plan || '—'}</span>
                        </td>
                        <td style={{ padding: '12px 14px', color: '#10b981', fontWeight: 700 }}>
                          {p.amount != null ? `${(p.amount / 100).toFixed(2)}€` : '—'}
                        </td>
                        <td style={{ padding: '12px 14px' }}><StatusBadge status={p.status} /></td>
                        <td style={{ padding: '12px 14px', color: '#475569', fontSize: 12 }}>
                          {p.createdAt ? new Date(p.createdAt).toLocaleDateString('fr-FR') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Remboursements */}
        {activeTab === 'refunds' && (
          <div>
            {/* Sélecteur gateway */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
              {[
                { key: 'stripe',  label: '💳 Stripe',   color: '#6366f1' },
                { key: 'kkiapay', label: '📱 KKiaPay',  color: '#f59e0b' },
              ].map(gw => (
                <button key={gw.key}
                  onClick={() => setRefundForm({ paymentId: '', reason: '', amount: '', gateway: gw.key })}
                  style={{ flex: 1, padding: '10px 16px', borderRadius: 8, border: `2px solid ${refundForm.gateway === gw.key ? gw.color : '#334155'}`, background: refundForm.gateway === gw.key ? `${gw.color}22` : '#0f172a', color: refundForm.gateway === gw.key ? gw.color : '#64748b', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s' }}>
                  {gw.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              {/* Formulaire */}
              <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 24 }}>
                <SectionHeader
                  icon="↩️"
                  title={t('admin.fin.refundSection')}
                  sub={refundForm.gateway === 'kkiapay' ? 'Remboursement Mobile Money via KKiaPay' : 'Remboursement par carte via Stripe'}
                />

                <div style={{ background: '#78350f22', border: '1px solid #f59e0b33', borderRadius: 8, padding: '12px 16px', marginBottom: 20 }}>
                  <p style={{ color: '#fbbf24', fontSize: 12, margin: 0, lineHeight: 1.7 }}>
                    ⚠️ Le remboursement est irréversible. Vérifiez l'ID de transaction avant de procéder. Les Agents IA ne seront pas affectés.
                  </p>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>
                    {refundForm.gateway === 'kkiapay' ? 'ID de transaction KKiaPay *' : `${t('admin.fin.refundId')} *`}
                  </label>
                  <input
                    value={refundForm.paymentId}
                    onChange={e => setRefundForm({ ...refundForm, paymentId: e.target.value })}
                    placeholder={refundForm.gateway === 'kkiapay' ? 'TXN_KKIAPAY_XXXX...' : 'pi_3ABC123...'}
                    style={{ width: '100%', padding: '10px 12px', background: '#1e293b', border: `1px solid ${refundForm.gateway === 'kkiapay' ? '#f59e0b55' : '#334155'}`, borderRadius: 8, color: 'white', boxSizing: 'border-box', outline: 'none', fontFamily: 'monospace', fontSize: 13 }}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>
                    {t('admin.fin.refundAmount')} <span style={{ color: '#475569' }}>(vide = remboursement total)</span>
                  </label>
                  <input
                    type="number" min="0.01" step="0.01"
                    value={refundForm.amount}
                    onChange={e => setRefundForm({ ...refundForm, amount: e.target.value })}
                    placeholder={refundForm.gateway === 'kkiapay' ? '5000 (XOF)' : '29.00 (€)'}
                    style={{ width: '100%', padding: '10px 12px', background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: 'white', boxSizing: 'border-box', outline: 'none', fontSize: 13, fontFamily: 'inherit' }}
                  />
                  {refundForm.gateway === 'kkiapay' && (
                    <p style={{ color: '#f59e0b', fontSize: 11, margin: '4px 0 0' }}>Montant en FCFA (XOF)</p>
                  )}
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ color: '#94a3b8', fontSize: 13, display: 'block', marginBottom: 6 }}>{t('admin.fin.refundReason')}</label>
                  <textarea
                    value={refundForm.reason}
                    onChange={e => setRefundForm({ ...refundForm, reason: e.target.value })}
                    placeholder="Raison du remboursement..."
                    rows={3}
                    style={{ width: '100%', padding: '10px 12px', background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: 'white', boxSizing: 'border-box', outline: 'none', fontSize: 13, fontFamily: 'inherit', resize: 'vertical' }}
                  />
                </div>

                <button
                  onClick={processRefund}
                  disabled={!refundForm.paymentId || refunding}
                  style={{ width: '100%', background: !refundForm.paymentId ? '#1e293b' : refundForm.gateway === 'kkiapay' ? '#f59e0b' : '#ef4444', color: !refundForm.paymentId ? '#475569' : 'white', border: 'none', borderRadius: 8, padding: '12px', cursor: !refundForm.paymentId ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 14, fontFamily: 'inherit', opacity: refunding ? 0.7 : 1 }}>
                  {refunding ? '⏳ Traitement en cours...' : `↩️ ${t('admin.fin.refundBtn')} (${refundForm.gateway === 'kkiapay' ? 'KKiaPay' : 'Stripe'})`}
                </button>
              </div>

              {/* Guide */}
              <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 24 }}>
                {refundForm.gateway === 'kkiapay' ? (
                  <>
                    <SectionHeader icon="📖" title="Comment retrouver l'ID de transaction KKiaPay ?" />
                    <div style={{ color: '#94a3b8', fontSize: 13, lineHeight: 1.8 }}>
                      <p>1. Connectez-vous au <a href="https://app.kkiapay.me" target="_blank" rel="noreferrer" style={{ color: '#f59e0b' }}>Dashboard KKiaPay</a></p>
                      <p>2. Allez dans <strong style={{ color: 'white' }}>Transactions → Historique</strong></p>
                      <p>3. Trouvez la transaction concernée et copiez son ID</p>
                      <p>4. Collez l'ID dans le formulaire</p>
                    </div>
                    <div style={{ background: '#0a0e1a', border: '1px solid #f59e0b33', borderRadius: 8, padding: '12px 16px', marginTop: 16 }}>
                      <p style={{ color: '#f59e0b', fontSize: 12, fontWeight: 700, margin: '0 0 8px' }}>📱 Opérateurs supportés</p>
                      <p style={{ color: '#475569', fontSize: 11, margin: 0 }}>MTN Mobile Money · Moov Money · Wave · Orange Money · Free Money</p>
                      <p style={{ color: '#475569', fontSize: 11, margin: '6px 0 0' }}>Zones : Bénin, Côte d'Ivoire, Sénégal, Togo, Burkina Faso, Niger…</p>
                    </div>
                  </>
                ) : (
                  <>
                    <SectionHeader icon="📖" title="Comment retrouver l'ID de paiement Stripe ?" />
                    <div style={{ color: '#94a3b8', fontSize: 13, lineHeight: 1.8 }}>
                      <p>1. Connectez-vous au <a href="https://dashboard.stripe.com" target="_blank" rel="noreferrer" style={{ color: '#6366f1' }}>Dashboard Stripe</a></p>
                      <p>2. Allez dans <strong style={{ color: 'white' }}>Paiements → Tous les paiements</strong></p>
                      <p>3. Trouvez le paiement et copiez son ID (commence par <code style={{ color: '#818cf8' }}>pi_</code>)</p>
                      <p>4. Collez l'ID dans le formulaire</p>
                    </div>
                    <div style={{ background: '#0a0e1a', border: '1px solid #1e293b', borderRadius: 8, padding: '12px 16px', marginTop: 16 }}>
                      <p style={{ color: '#475569', fontSize: 11, margin: 0 }}>Format : <code style={{ color: '#818cf8' }}>pi_3XXXXXXXXXXXXXXXXXX</code></p>
                      <p style={{ color: '#475569', fontSize: 11, margin: '6px 0 0' }}>Ou charge : <code style={{ color: '#818cf8' }}>ch_3XXXXXXXXXXXXXXXXXX</code></p>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
