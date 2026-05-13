// ─── DLA REGISTRY v2.2.9 — GDLPaymentModal.jsx ───────────────────────────────
// Remplace la modal Stripe + KkiaPay
// Affiche les instructions GDL + formulaire de confirmation TX Hash

import { useState } from 'react';
import { confirmGDLPayment } from '../../services/api';

export default function GDLPaymentModal({ plan, paymentInfo, billingPeriod, onClose, onSuccess }) {
  const [step,     setStep]     = useState('instructions'); // 'instructions' | 'confirm' | 'success' | 'error'
  const [txHash,   setTxHash]   = useState('');
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [copied,   setCopied]   = useState(false);

  const isLifetime = plan.key === 'LIFETIME';

  function copyAddress() {
    navigator.clipboard.writeText(paymentInfo.walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  function copyAmount() {
    navigator.clipboard.writeText(String(paymentInfo.amount));
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleConfirm() {
    setError('');
    if (!txHash || !txHash.startsWith('0x') || txHash.length !== 66) {
      setError('TX Hash invalide. Format attendu : 0x suivi de 64 caractères hexadécimaux.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await confirmGDLPayment(txHash, paymentInfo.reference);
      if (data?.success) {
        setStep('success');
        setTimeout(() => onSuccess(), 3000);
      } else {
        setError(data?.error?.message || 'Vérification échouée. Réessayez.');
      }
    } catch (e) {
      setError(e.response?.data?.error?.message || 'Erreur lors de la vérification on-chain. Réessayez dans quelques instants.');
    } finally {
      setLoading(false);
    }
  }

  // ── Styles ──────────────────────────────────────────────────────────────────
  const overlay = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 };
  const box     = { background: '#0f172a', border: '1px solid #334155', borderRadius: 20, padding: 32, width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 60px #000' };
  const inp     = { width: '100%', background: '#1e293b', border: '1px solid #334155', borderRadius: 10, padding: '12px 14px', color: '#fff', fontSize: 13, fontFamily: 'monospace', outline: 'none', boxSizing: 'border-box' };
  const btn     = (bg, color='#fff') => ({ width: '100%', padding: '13px', borderRadius: 12, border: 'none', background: bg, color, fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', marginTop: 8, transition: 'opacity .2s' });
  const code    = { fontFamily: 'monospace', fontSize: 12, background: '#1e293b', color: '#F97316', padding: '10px 14px', borderRadius: 10, display: 'block', wordBreak: 'break-all', border: '1px solid rgba(249,115,22,0.2)' };
  const step2   = { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderRadius: 10, background: '#1e293b', border: '1px solid #334155', marginBottom: 12 };
  const dot     = (color) => ({ width: 24, height: 24, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12, color: '#fff', flexShrink: 0 });

  return (
    <div style={overlay} onClick={onClose}>
      <div style={box} onClick={e => e.stopPropagation()}>

        {/* ── ÉTAPE 1 : Instructions ── */}
        {step === 'instructions' && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <span style={{ fontSize: 28 }}>🪙</span>
              <div>
                <h3 style={{ color: '#fff', margin: 0, fontSize: 18 }}>Paiement en GDL</h3>
                <p style={{ color: '#64748b', margin: 0, fontSize: 13 }}>Plan {plan.key} — {paymentInfo.amount.toLocaleString('fr-FR')} GDL{isLifetime ? ' (unique)' : `/${billingPeriod === 'annual' ? 'an' : 'mois'}`}</p>
              </div>
            </div>

            {/* Étapes */}
            <div style={{ marginBottom: 20 }}>
              {[
                { n: 1, label: 'Ouvrez votre wallet', desc: 'MetaMask, Trust Wallet, BinanceChain Wallet...' },
                { n: 2, label: `Réseau : ${paymentInfo.chainId === 97 ? 'BSC Testnet' : 'BNB Smart Chain Mainnet'}`, desc: `Chain ID : ${paymentInfo.chainId}` },
                { n: 3, label: `Envoyez exactement ${paymentInfo.amount.toLocaleString('fr-FR')} GDL`, desc: 'Token DJOLOG (GDL) — Contrat BEP-20' },
                { n: 4, label: 'À cette adresse', desc: '' },
              ].map(s => (
                <div key={s.n} style={step2}>
                  <div style={dot('#7C3AED')}>{s.n}</div>
                  <div>
                    <div style={{ color: '#fff', fontWeight: 600, fontSize: 13 }}>{s.label}</div>
                    {s.desc && <div style={{ color: '#64748b', fontSize: 12 }}>{s.desc}</div>}
                  </div>
                </div>
              ))}
            </div>

            {/* Wallet address */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ color: '#94a3b8', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', display: 'block', marginBottom: 6 }}>
                Adresse de réception DLA Registry
              </label>
              <code style={code}>{paymentInfo.walletAddress}</code>
              <button onClick={copyAddress} style={{ ...btn('rgba(124,58,237,0.15)', '#A855F7'), marginTop: 8, border: '1px solid rgba(124,58,237,0.3)' }}>
                {copied ? '✅ Copié !' : '📋 Copier l\'adresse'}
              </button>
            </div>

            {/* Montant */}
            <div style={{ marginBottom: 20, padding: '14px 16px', borderRadius: 12, background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.2)' }}>
              <div style={{ color: '#F97316', fontWeight: 700, fontSize: 13, marginBottom: 4 }}>Montant exact à envoyer</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontFamily: 'monospace', fontSize: 22, fontWeight: 800, color: '#F97316' }}>
                  {paymentInfo.amount.toLocaleString('fr-FR')} GDL
                </span>
                <button onClick={copyAmount} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid rgba(249,115,22,0.3)', background: 'transparent', color: '#F97316', fontWeight: 600, fontSize: 12, cursor: 'pointer' }}>
                  📋 Copier
                </button>
              </div>
              <div style={{ color: '#92400E', fontSize: 12, marginTop: 4 }}>≈ {paymentInfo.amountUSD} USD</div>
            </div>

            {/* LEVEE */}
            <div style={{ padding: '10px 14px', borderRadius: 10, background: '#1e293b', marginBottom: 20, fontSize: 12, color: '#64748b' }}>
              <span style={{ color: '#7C3AED', fontWeight: 700 }}>Système LEVEE DJOLOGBAHA™</span> — {paymentInfo.levee?.total}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={() => setStep('confirm')} style={{ ...btn('#7C3AED'), flex: 2 }}>
                ✅ J'ai envoyé les GDL → Confirmer
              </button>
              <button onClick={onClose} style={{ ...btn('#1e293b', '#94a3b8'), flex: 1, border: '1px solid #334155' }}>
                Annuler
              </button>
            </div>
          </>
        )}

        {/* ── ÉTAPE 2 : Confirmation TX Hash ── */}
        {step === 'confirm' && (
          <>
            <h3 style={{ color: '#fff', margin: '0 0 6px', fontSize: 18 }}>🔍 Confirmer le paiement</h3>
            <p style={{ color: '#64748b', fontSize: 13, margin: '0 0 24px' }}>
              Entrez le TX Hash de votre transaction GDL pour activer votre plan.
            </p>

            <div style={{ marginBottom: 8 }}>
              <label style={{ color: '#94a3b8', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', display: 'block', marginBottom: 6 }}>
                TX Hash de la transaction BEP-20
              </label>
              <input
                type="text"
                value={txHash}
                onChange={e => setTxHash(e.target.value.trim())}
                placeholder="0xabcdef1234567890..."
                style={{ ...inp, borderColor: txHash && !txHash.startsWith('0x') ? '#EF4444' : '#334155' }}
              />
              <p style={{ color: '#475569', fontSize: 11, margin: '6px 0 0' }}>
                Trouvez votre TX Hash sur BscScan ou dans votre wallet après l'envoi.
              </p>
            </div>

            <div style={{ padding: '10px 14px', borderRadius: 10, background: '#1e293b', marginBottom: 16, fontSize: 12 }}>
              <span style={{ color: '#94a3b8' }}>Référence : </span>
              <code style={{ color: '#7C3AED' }}>{paymentInfo.reference}</code>
            </div>

            {error && (
              <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: 13, marginBottom: 12 }}>
                ⚠️ {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={handleConfirm}
                disabled={loading || !txHash}
                style={{ ...btn('#10B981'), flex: 2, opacity: loading || !txHash ? 0.6 : 1 }}>
                {loading ? '⏳ Vérification on-chain...' : '🔗 Vérifier et activer'}
              </button>
              <button onClick={() => setStep('instructions')} style={{ ...btn('#1e293b', '#94a3b8'), flex: 1, border: '1px solid #334155' }}>
                ← Retour
              </button>
            </div>

            <a href={`https://${paymentInfo.chainId === 97 ? 'testnet.' : ''}bscscan.com`} target="_blank" rel="noopener noreferrer"
              style={{ display: 'block', textAlign: 'center', marginTop: 14, color: '#F97316', fontSize: 12, textDecoration: 'none' }}>
              🔍 Ouvrir BscScan pour trouver votre TX Hash →
            </a>
          </>
        )}

        {/* ── SUCCÈS ── */}
        {step === 'success' && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🎉</div>
            <h3 style={{ color: '#10B981', fontSize: 22, margin: '0 0 8px' }}>Paiement confirmé !</h3>
            <p style={{ color: '#94a3b8', fontSize: 14, marginBottom: 20 }}>
              Plan <strong style={{ color: '#fff' }}>{plan.key}</strong> activé avec succès.
            </p>
            <p style={{ color: '#475569', fontSize: 12 }}>Redirection en cours...</p>
          </div>
        )}

      </div>
    </div>
  );
}
