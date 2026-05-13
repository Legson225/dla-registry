// ─── DLA REGISTRY v2.2.9 — Pricing.jsx (migré GDL) ──────────────────────────
// Migration : Stripe + KKiaPay → DJOLOG (GDL) BNB Smart Chain

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import Layout from '../components/Common/Layout';
import GDLPaymentModal from '../components/Payment/GDLPaymentModal';
import api from '../services/api';

const GDL_WALLET = import.meta.env.VITE_GDL_WALLET || '0xDa46212A32596AE34857b33b71b28B7480F41F59';

export default function Pricing() {
  const { t } = useTranslation();
  const currentTier = useSelector(s => s.auth?.user?.tier || s.user?.tier || 'FREE');

  const [loading,      setLoading]      = useState(null);
  const [error,        setError]        = useState(null);
  const [modal,        setModal]        = useState(null);   // Plan sélectionné
  const [paymentInfo,  setPaymentInfo]  = useState(null);   // Réponse /payments/initiate
  const [billingPeriod, setBillingPeriod] = useState('monthly');

  // ── Plans ─────────────────────────────────────────────────────────────────
  const plans = [
    {
      key: 'FREE', gdl: 0, usd: 0, color: '#64748b',
      features: [
        `3 ${t('pricing.features.licenses')}`,
        `1 ${t('pricing.features.activations')}`,
        `10 ${t('pricing.features.validations')}`,
        '1 clé API',
      ],
    },
    {
      key: 'PREMIUM',
      gdl: { monthly: 744,   annual: 7980   }, usd: 29,
      color: '#7C3AED', popular: true,
      features: [
        `50 ${t('pricing.features.licenses')}`,
        `5 ${t('pricing.features.activations')}`,
        `100 ${t('pricing.features.validations')}`,
        '5 clés API',
        `${t('pricing.features.support')} prioritaire`,
      ],
    },
    {
      key: 'ENTERPRISE',
      gdl: { monthly: 2538,  annual: 27200  }, usd: 99,
      color: '#F97316',
      features: [
        'Licences illimitées',
        'Activations illimitées',
        `1000 ${t('pricing.features.validations')}`,
        'Support dédié',
        'SLA garanti',
      ],
    },
    {
      key: 'LIFETIME',
      gdl: { once: 12800 }, usd: 499,
      color: '#10B981',
      features: [
        'Accès à vie — sans abonnement',
        'Licences illimitées',
        'Activations illimitées',
        'Toutes les fonctionnalités',
        'Support prioritaire à vie',
      ],
    },
  ];

  const order       = ['FREE', 'PREMIUM', 'ENTERPRISE', 'LIFETIME'];
  const isCurrent   = k => k === currentTier;
  const isDowngrade = k => order.indexOf(k) < order.indexOf(currentTier);
  const isLifetime  = k => k === 'LIFETIME';

  // Montant GDL selon plan et période
  const getGDL = (plan) => {
    if (!plan.gdl || plan.gdl === 0) return 0;
    if (isLifetime(plan.key)) return plan.gdl.once;
    return billingPeriod === 'annual' ? plan.gdl.annual : plan.gdl.monthly;
  };

  // ── Initier le paiement GDL ───────────────────────────────────────────────
  const handleSubscribe = async (plan) => {
    setLoading(plan.key);
    setError(null);
    try {
      const { data } = await api.post('/payments/initiate', {
        plan:          plan.key,
        billingPeriod: isLifetime(plan.key) ? 'once' : billingPeriod,
      });

      if (data?.success && data?.data) {
        setPaymentInfo(data.data);  // Ouvre la modal GDL
        setModal(plan);
      } else {
        setError(data?.error?.message || 'Erreur lors de la création du paiement GDL.');
      }
    } catch (e) {
      setError(e.response?.data?.error?.message || e.message || 'Impossible de contacter le serveur.');
    } finally {
      setLoading(null);
    }
  };

  const btnBase = {
    width: '100%', padding: '12px', border: 'none',
    borderRadius: '8px', fontWeight: '600', fontSize: '15px',
    fontFamily: "'Segoe UI', sans-serif",
  };

  const s = {
    page:      { padding: '32px', fontFamily: "'Segoe UI', sans-serif" },
    header:    { textAlign: 'center', marginBottom: '40px' },
    title:     { color: 'white', fontSize: '36px', fontWeight: 'bold', margin: 0 },
    sub:       { color: '#64748b', marginTop: '12px', fontSize: '16px' },
    toggle:    { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, margin: '24px 0 0' },
    toggleBtn: (active) => ({
      padding: '8px 22px', borderRadius: 20, border: 'none', cursor: 'pointer',
      fontWeight: 600, fontSize: 13, fontFamily: 'inherit',
      background: active ? '#7C3AED' : '#1e293b',
      color: active ? '#fff' : '#94a3b8',
      transition: 'all .2s',
    }),
    savings:   { marginLeft: 8, padding: '3px 10px', borderRadius: 12, background: '#10B981', color: '#fff', fontSize: 11, fontWeight: 700 },
    grid:      { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '24px', maxWidth: '1100px', margin: '0 auto' },
    card:      (plan, current) => ({
      background: '#1e293b', borderRadius: '16px', padding: '28px',
      border: `2px solid ${current || plan.popular ? plan.color : '#334155'}`,
      position: 'relative',
      opacity: isDowngrade(plan.key) ? 0.55 : 1,
      transform: current ? 'scale(1.02)' : 'scale(1)',
      transition: 'transform 0.2s, box-shadow 0.2s',
    }),
    badge:     (color) => ({
      position: 'absolute', top: '-12px', left: '50%', transform: 'translateX(-50%)',
      background: color, color: 'white', padding: '4px 16px', borderRadius: '20px',
      fontSize: '12px', fontWeight: '700', whiteSpace: 'nowrap',
    }),
    price:     { color: 'white', fontSize: '36px', fontWeight: 'bold' },
    gdlAmount: { color: '#F97316', fontSize: '13px', marginTop: 4, display: 'block' },
    usdRef:    { color: '#475569', fontSize: '12px', margin: '0 0 20px' },
    featureList: { listStyle: 'none', padding: 0, margin: '0 0 28px' },
    feature:   { color: '#cbd5e1', padding: '7px 0', borderBottom: '1px solid #0f172a', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' },
    check:     { color: '#10b981' },
    footer:    { textAlign: 'center', color: '#475569', fontSize: '12px', marginTop: '32px' },
    wallet:    { fontFamily: 'monospace', fontSize: 11, color: '#7C3AED', wordBreak: 'break-all', background: '#0f172a', padding: '8px 12px', borderRadius: 8, marginTop: 8, display: 'block' },
  };

  return (
    <Layout>
      <div style={s.page}>

        {/* Header */}
        <div style={s.header}>
          <h1 style={s.title}>{t('pricing.title')}</h1>
          <p style={s.sub}>DLA Registry — {t('app.tagline')}</p>

          {/* Toggle mensuel / annuel */}
          <div style={s.toggle}>
            <button style={s.toggleBtn(billingPeriod === 'monthly')} onClick={() => setBillingPeriod('monthly')}>
              Mensuel
            </button>
            <button style={s.toggleBtn(billingPeriod === 'annual')} onClick={() => setBillingPeriod('annual')}>
              Annuel <span style={s.savings}>-10%</span>
            </button>
          </div>

          {/* GDL info */}
          <div style={{ marginTop: 20, display: 'inline-flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 20, background: 'rgba(124,58,237,0.15)', border: '1px solid rgba(124,58,237,0.3)' }}>
            <span style={{ color: '#F97316', fontWeight: 700, fontSize: 13 }}>🪙 Paiements en DJOLOG (GDL) uniquement</span>
            <span style={{ color: '#64748b', fontSize: 12 }}>— BNB Smart Chain (BEP-20)</span>
          </div>
        </div>

        {/* Erreur */}
        {error && (
          <div style={{ maxWidth: 700, margin: '0 auto 24px', background: '#2e0d0d', border: '1px solid #ef444433', borderRadius: 10, padding: '12px 20px', color: '#f87171', fontSize: 14, textAlign: 'center' }}>
            ⚠️ {error}
            <button onClick={() => setError(null)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', marginLeft: 12, fontSize: 16 }}>✕</button>
          </div>
        )}

        {/* Plans */}
        <div style={s.grid}>
          {plans.map(plan => {
            const current  = isCurrent(plan.key);
            const busy     = loading === plan.key;
            const gdlAmt   = getGDL(plan);

            return (
              <div key={plan.key} style={s.card(plan, current)}>

                {/* Badges */}
                {plan.popular && !current && (
                  <div style={s.badge('#7C3AED')}>⭐ {t('pricing.mostPopular')}</div>
                )}
                {current && (
                  <div style={s.badge(plan.color)}>✓ Plan actuel</div>
                )}
                {isLifetime(plan.key) && !current && (
                  <div style={s.badge('#10B981')}>♾️ Accès à vie</div>
                )}

                {/* Nom du plan */}
                <h2 style={{ color: plan.color, margin: current || plan.popular ? '16px 0 8px' : '0 0 8px', fontSize: '20px' }}>
                  {t(`tiers.${plan.key}`)}
                </h2>

                {/* Prix */}
                <div style={{ marginBottom: 4 }}>
                  {plan.gdl === 0 ? (
                    <span style={{ ...s.price, color: '#10B981' }}>Gratuit</span>
                  ) : (
                    <>
                      <span style={s.price}>{gdlAmt.toLocaleString('fr-FR')}</span>
                      <span style={{ color: '#F97316', fontSize: 16, fontWeight: 700, marginLeft: 4 }}>GDL</span>
                      <span style={{ color: '#64748b', fontSize: 13 }}>
                        {isLifetime(plan.key) ? ' (paiement unique)' : `/${billingPeriod === 'annual' ? 'an' : 'mois'}`}
                      </span>
                    </>
                  )}
                </div>
                {plan.usd > 0 && (
                  <p style={s.usdRef}>≈ {plan.usd}{isLifetime(plan.key) ? ' USD (unique)' : ` USD/${billingPeriod === 'annual' ? 'an' : 'mois'}`}</p>
                )}

                {/* Features */}
                <ul style={s.featureList}>
                  {plan.features.map(f => (
                    <li key={f} style={s.feature}>
                      <span style={s.check}>✓</span> {f}
                    </li>
                  ))}
                </ul>

                {/* Bouton */}
                {current ? (
                  <button disabled style={{ ...btnBase, background: '#334155', color: '#94a3b8', cursor: 'not-allowed' }}>
                    {t('pricing.current')}
                  </button>
                ) : isDowngrade(plan.key) ? (
                  <button disabled style={{ ...btnBase, background: '#1e293b', color: '#475569', border: '1px solid #334155', cursor: 'not-allowed' }}>
                    Plan inférieur
                  </button>
                ) : plan.gdl === 0 ? (
                  <button disabled style={{ ...btnBase, background: '#334155', color: '#94a3b8', cursor: 'not-allowed' }}>
                    Plan actuel
                  </button>
                ) : (
                  <button
                    onClick={() => handleSubscribe(plan)}
                    disabled={busy}
                    style={{ ...btnBase, background: busy ? '#334155' : plan.color, color: 'white', cursor: busy ? 'wait' : 'pointer', opacity: busy ? 0.7 : 1, transition: 'opacity 0.2s' }}>
                    {busy ? '⏳ Chargement...' : `🪙 Payer ${gdlAmt.toLocaleString('fr-FR')} GDL`}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer info GDL */}
        <div style={{ ...s.footer, maxWidth: 700, margin: '32px auto 0' }}>
          <p style={{ marginBottom: 6 }}>
            🪙 Paiements exclusivement en <strong style={{ color: '#F97316' }}>DJOLOG (GDL)</strong> — Réseau BNB Smart Chain (BEP-20)
          </p>
          <p style={{ marginBottom: 4 }}>Adresse de réception officielle DLA Registry :</p>
          <code style={s.wallet}>{GDL_WALLET}</code>
          <p style={{ marginTop: 8, fontSize: 11, color: '#334155' }}>
            Système LEVEE DJOLOGBAHA™ — 2% développement + 1% charité distribués automatiquement
          </p>
        </div>
      </div>

      {/* Modal GDL Payment */}
      {modal && paymentInfo && (
        <GDLPaymentModal
          plan={modal}
          paymentInfo={paymentInfo}
          billingPeriod={billingPeriod}
          onClose={() => { setModal(null); setPaymentInfo(null); }}
          onSuccess={() => { setModal(null); setPaymentInfo(null); window.location.reload(); }}
        />
      )}
    </Layout>
  );
}
