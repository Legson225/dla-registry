// ─── DLA REGISTRY v2.2.9 — GDLPaymentStatus.jsx ─────────────────────────────
// Composant d'affichage de l'historique des paiements GDL

import { useState, useEffect } from 'react';
import { getPaymentHistory, getSubscription } from '../../services/api';

const BSC_EXPLORER = (chainId) =>
  chainId === 97 ? 'https://testnet.bscscan.com' : 'https://bscscan.com';

export default function GDLPaymentStatus() {
  const [payments,     setPayments]     = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState('');

  useEffect(() => {
    Promise.all([
      getPaymentHistory().then(r => setPayments(r.data?.data?.payments || [])),
      getSubscription().then(r => setSubscription(r.data?.data?.subscription || null)),
    ])
    .catch(e => setError(e.message))
    .finally(() => setLoading(false));
  }, []);

  const statusColor = {
    PENDING:   '#F59E0B',
    COMPLETED: '#10B981',
    FAILED:    '#EF4444',
    REFUNDED:  '#06B6D4',
    CANCELLED: '#64748b',
    EXPIRED:   '#EF4444',
  };

  if (loading) return <div style={{ color: '#64748b', padding: 20 }}>Chargement...</div>;
  if (error)   return <div style={{ color: '#f87171', padding: 20 }}>Erreur : {error}</div>;

  return (
    <div style={{ fontFamily: "'Segoe UI', sans-serif" }}>

      {/* Abonnement actif */}
      {subscription && (
        <div style={{ padding: '16px 20px', borderRadius: 14, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.25)', marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div style={{ color: '#10B981', fontWeight: 700, fontSize: 14 }}>✅ Abonnement GDL actif</div>
              <div style={{ color: '#94a3b8', fontSize: 12, marginTop: 2 }}>
                Plan {subscription.tier} · {subscription.billingPeriod === 'once' ? 'LIFETIME ♾️' : `Expire le ${new Date(subscription.currentPeriodEnd).toLocaleDateString('fr-FR')}`}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: '#F97316', fontWeight: 700 }}>{subscription.amountGDL?.toLocaleString('fr-FR')} GDL</div>
              <div style={{ color: '#475569', fontSize: 11 }}>payé</div>
            </div>
          </div>
        </div>
      )}

      {/* Historique */}
      <h3 style={{ color: '#e2e8f0', fontSize: 16, fontWeight: 700, margin: '0 0 14px' }}>
        Historique des paiements GDL
      </h3>

      {payments.length === 0 ? (
        <div style={{ padding: 24, textAlign: 'center', color: '#475569', background: '#1e293b', borderRadius: 12 }}>
          Aucun paiement GDL enregistré.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {payments.map(p => (
            <div key={p.id} style={{ padding: '14px 16px', borderRadius: 12, background: '#1e293b', border: '1px solid #334155' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div style={{ color: '#e2e8f0', fontWeight: 600, fontSize: 14 }}>{p.description || `Plan ${p.tier}`}</div>
                  <div style={{ color: '#475569', fontSize: 12, marginTop: 2 }}>
                    {new Date(p.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </div>
                  {p.reference && (
                    <div style={{ color: '#334155', fontSize: 11, fontFamily: 'monospace', marginTop: 2 }}>{p.reference}</div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: '#F97316', fontWeight: 700 }}>{p.amount?.toLocaleString('fr-FR')} GDL</div>
                  <div style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 6, background: `${statusColor[p.status]}20`, color: statusColor[p.status], fontSize: 11, fontWeight: 700, marginTop: 2 }}>
                    {p.status}
                  </div>
                </div>
              </div>
              {/* TX Hash BSC */}
              {p.txHash && (
                <a
                  href={`${BSC_EXPLORER(p.chainId || 56)}/tx/${p.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: 'block', marginTop: 8, color: '#7C3AED', fontSize: 11, fontFamily: 'monospace', textDecoration: 'none', wordBreak: 'break-all' }}>
                  🔗 {p.txHash}
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
