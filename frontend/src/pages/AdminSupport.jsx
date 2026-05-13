// src/pages/admin/AdminSupport.jsx — DLA Registry v2.2.9
// Support Technique manuel — N'affecte PAS les Agents IA
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const TIER_COLOR = { FREE: '#64748b', PREMIUM: '#6366f1', ENTERPRISE: '#f59e0b', LIFETIME: '#d4a017' };
const ROLE_CONFIG = { SUPER_ADMIN: { color: '#d4a017', label: '👑 Super Admin' }, ADMIN: { color: '#6366f1', label: '🛡️ Admin' }, USER: { color: '#64748b', label: '👤 Utilisateur' } };

const STATUS_LICENSE = {
  ACTIVE:    '#22c55e',
  EXPIRED:   '#f97316',
  REVOKED:   '#ef4444',
  SUSPENDED: '#eab308',
  INACTIVE:  '#6366f1',
};

function Avatar({ user, size = 40 }) {
  const colors = ['#6366f1', '#f59e0b', '#10b981', '#ec4899', '#3b82f6'];
  const color = colors[(user?.firstName?.charCodeAt(0) || 0) % colors.length];
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: size * 0.35, flexShrink: 0 }}>
      {(user?.firstName?.[0] || '?').toUpperCase()}{(user?.lastName?.[0] || '').toUpperCase()}
    </div>
  );
}

function ActionButton({ icon, label, color, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{ display: 'flex', alignItems: 'center', gap: 8, background: color + '18', border: `1px solid ${color}44`, color, padding: '10px 16px', borderRadius: 8, cursor: disabled ? 'not-allowed' : 'pointer', fontSize: 13, fontFamily: 'inherit', fontWeight: 600, width: '100%', opacity: disabled ? 0.5 : 1, transition: 'all 0.15s' }}
      onMouseEnter={e => { if (!disabled) e.currentTarget.style.background = color + '30'; }}
      onMouseLeave={e => { if (!disabled) e.currentTarget.style.background = color + '18'; }}
    >
      <span style={{ fontSize: 16 }}>{icon}</span>
      {label}
    </button>
  );
}

export default function AdminSupport() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [users, setUsers]         = useState([]);
  const [selected, setSelected]   = useState(null);
  const [userDetails, setDetails] = useState(null);
  const [loading, setLoading]     = useState(true);
  const [detailLoading, setDL]    = useState(false);
  const [search, setSearch]       = useState('');
  const [message, setMessage]     = useState(null);
  const [note, setNote]           = useState('');
  const [notes, setNotes]         = useState({});
  const [actionHistory, setHistory] = useState({});
  const [processing, setProcessing] = useState('');

  const showMsg = (ok, text) => {
    setMessage({ ok, text });
    setTimeout(() => setMessage(null), 5000);
  };

  useEffect(() => {
    api.get('/admin/users?limit=200')
      .then(r => setUsers(r.data?.data?.users || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const selectUser = async (user) => {
    setSelected(user);
    setDL(true);
    setDetails(null);
    try {
      // Charge détails utilisateur + ses licences
      const [licRes] = await Promise.all([
        api.get(`/admin/licenses?userId=${user.id}&limit=50`).catch(() =>
          api.get(`/licenses?userId=${user.id}&limit=50`).catch(() => null)
        ),
      ]);
      setDetails({
        ...user,
        licenses: licRes?.data?.data?.licenses || licRes?.data?.data || [],
      });
    } catch (_) {
      setDetails({ ...user, licenses: [] });
    } finally {
      setDL(false);
    }
  };

  const recordAction = (userId, text) => {
    const timestamp = new Date().toLocaleString('fr-FR');
    setHistory(prev => ({
      ...prev,
      [userId]: [{ text, timestamp }, ...(prev[userId] || [])].slice(0, 20),
    }));
  };

  const handleResetPassword = async (user) => {
    if (!window.confirm(t('admin.sup.confirmReset') + ` (${user.email})`)) return;
    setProcessing('reset');
    try {
      await api.post(`/admin/users/${user.id}/reset-password`);
      showMsg(true, `✅ Lien de réinitialisation envoyé à ${user.email}`);
      recordAction(user.id, `🔑 Réinitialisation de mot de passe envoyée à ${user.email}`);
    } catch (e) {
      showMsg(false, t('admin.sup.actionError') + ' — ' + (e.response?.data?.error?.message || t('common.error')));
    } finally {
      setProcessing('');
    }
  };

  const handleUnlock = async (user) => {
    if (!window.confirm(t('admin.sup.confirmUnlock') + ` (${user.email})`)) return;
    setProcessing('unlock');
    try {
      await api.post(`/admin/users/${user.id}/unlock`);
      showMsg(true, `✅ Compte de ${user.email} déverrouillé`);
      recordAction(user.id, `🔓 Compte déverrouillé`);
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: true } : u));
      setSelected(prev => prev?.id === user.id ? { ...prev, isActive: true } : prev);
    } catch (e) {
      showMsg(false, t('admin.sup.actionError') + ' — ' + (e.response?.data?.error?.message || t('common.error')));
    } finally {
      setProcessing('');
    }
  };

  const handleToggleActive = async (user) => {
    const newState = !user.isActive;
    const action = newState ? 'activer' : 'désactiver';
    if (!window.confirm(`Voulez-vous ${action} le compte de ${user.email} ?`)) return;
    setProcessing('toggle');
    try {
      await api.patch(`/admin/users/${user.id}`, { isActive: newState });
      showMsg(true, `✅ Compte ${newState ? 'activé' : 'désactivé'} : ${user.email}`);
      recordAction(user.id, `${newState ? '✅ Compte activé' : '⛔ Compte désactivé'}`);
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: newState } : u));
      if (selected?.id === user.id) setSelected(prev => ({ ...prev, isActive: newState }));
    } catch (e) {
      showMsg(false, t('admin.sup.actionError') + ' — ' + (e.response?.data?.error?.message || t('common.error')));
    } finally {
      setProcessing('');
    }
  };

  const handleSendEmail = async (user) => {
    const subject = window.prompt(`Sujet de l'email à ${user.email} :`);
    if (!subject) return;
    setProcessing('email');
    try {
      await api.post(`/admin/users/${user.id}/email`, { subject, body: note || '(Message envoyé depuis le support admin)' });
      showMsg(true, `✅ Email envoyé à ${user.email}`);
      recordAction(user.id, `📧 Email envoyé : "${subject}"`);
    } catch (e) {
      showMsg(false, t('admin.sup.actionError') + ' — ' + (e.response?.data?.error?.message || t('common.error')));
    } finally {
      setProcessing('');
    }
  };

  const saveNote = () => {
    if (!note.trim() || !selected) return;
    const userId = selected.id;
    setNotes(prev => ({ ...prev, [userId]: note }));
    recordAction(userId, `📝 Note enregistrée : "${note.slice(0, 60)}${note.length > 60 ? '…' : ''}"`);
    showMsg(true, '✅ Note enregistrée localement');
  };

  const filtered = users.filter(u => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (u.email || '').toLowerCase().includes(q) ||
      (u.firstName || '').toLowerCase().includes(q) ||
      (u.lastName || '').toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ background: '#020818', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif", color: 'white' }}>

      {/* Header */}
      <div style={{ background: 'linear-gradient(135deg,#041230,#0a0f1e)', borderBottom: '1px solid #1e3a5f', padding: '0 32px' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', height: 60, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => navigate('/admin')} style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 22, padding: '0 6px 0 0' }}>←</button>
          <span style={{ color: '#d4a017', fontWeight: 800, fontSize: 16 }}>🏛 DLA Registry</span>
          <span style={{ color: '#334155' }}>·</span>
          <span style={{ color: '#64748b', fontSize: 13 }}>{t('admin.title')}</span>
          <span style={{ color: '#334155' }}>·</span>
          <span style={{ color: '#94a3b8', fontSize: 13 }}>🎧 {t('admin.sup.title')}</span>
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '28px 32px' }}>

        {/* Titre */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ color: 'white', fontSize: 22, margin: '0 0 6px', fontWeight: 800 }}>
            🎧 {t('admin.sup.title')}
          </h1>
          <p style={{ color: '#475569', fontSize: 13, margin: 0 }}>{t('admin.sup.subtitle')}</p>
        </div>

        {/* Avertissement agents IA */}
        <div style={{ background: '#064e3b22', border: '1px solid #065f4644', borderRadius: 10, padding: '12px 18px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 20 }}>🤖</span>
          <p style={{ color: '#34d399', fontSize: 13, margin: 0 }}><strong>{t('admin.sup.warningAI')}</strong></p>
        </div>

        {/* Message */}
        {message && (
          <div style={{ background: message.ok ? '#064e3b' : '#7f1d1d', color: 'white', padding: '12px 18px', borderRadius: 8, marginBottom: 20, fontSize: 13 }}>
            {message.text}
          </div>
        )}

        {/* Layout 2 colonnes */}
        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20, minHeight: '60vh' }}>

          {/* Colonne gauche — Liste utilisateurs */}
          <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

            {/* Recherche */}
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #1e293b' }}>
              <input
                placeholder={`🔍 ${t('admin.sup.search')}`}
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', background: '#020818', border: '1px solid #1e293b', borderRadius: 8, color: '#e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }}
              />
              <p style={{ color: '#475569', fontSize: 11, margin: '8px 0 0' }}>
                {filtered.length} utilisateur(s)
              </p>
            </div>

            {/* Liste */}
            <div style={{ flex: 1, overflowY: 'auto' }}>
              {loading ? (
                <div style={{ padding: 32, textAlign: 'center', color: '#475569' }}>⏳ {t('admin.loading')}</div>
              ) : filtered.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center', color: '#475569' }}>{t('admin.sup.noUsers')}</div>
              ) : filtered.map(u => {
                const rc = ROLE_CONFIG[u.role] || ROLE_CONFIG.USER;
                const isSelected = selected?.id === u.id;
                return (
                  <button
                    key={u.id}
                    onClick={() => selectUser(u)}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 12,
                      padding: '12px 16px', background: isSelected ? '#1e293b' : 'transparent',
                      border: 'none', borderBottom: '1px solid #111827',
                      cursor: 'pointer', textAlign: 'left', transition: 'background 0.15s',
                    }}
                    onMouseEnter={e => { if (!isSelected) e.currentTarget.style.background = '#0f172a'; }}
                    onMouseLeave={e => { if (!isSelected) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <div style={{ position: 'relative' }}>
                      <Avatar user={u} size={36} />
                      <div style={{ position: 'absolute', bottom: 0, right: 0, width: 10, height: 10, borderRadius: '50%', background: u.isActive ? '#22c55e' : '#ef4444', border: '2px solid #0f172a' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ color: isSelected ? 'white' : '#e2e8f0', margin: '0 0 2px', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {u.firstName} {u.lastName}
                      </p>
                      <p style={{ color: '#64748b', margin: 0, fontSize: 11, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.email}</p>
                    </div>
                    <div>
                      <span style={{ background: (TIER_COLOR[u.tier] || '#64748b') + '18', color: TIER_COLOR[u.tier] || '#64748b', padding: '2px 6px', borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                        {u.tier}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Colonne droite — Détails & Actions */}
          <div>
            {!selected ? (
              <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 48, textAlign: 'center', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
                <span style={{ fontSize: 48 }}>🎧</span>
                <p style={{ color: '#475569', fontSize: 14 }}>{t('admin.sup.selectUser')}</p>
              </div>
            ) : detailLoading ? (
              <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 48, textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, border: '3px solid #1e293b', borderTop: '3px solid #6366f1', borderRadius: '50%', margin: '0 auto 16px' }} />
                <p style={{ color: '#475569' }}>{t('admin.loading')}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                {/* Profil utilisateur */}
                <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
                    <Avatar user={selected} size={52} />
                    <div style={{ flex: 1 }}>
                      <h3 style={{ color: 'white', margin: '0 0 4px', fontSize: 17, fontWeight: 700 }}>
                        {selected.firstName} {selected.lastName}
                      </h3>
                      <p style={{ color: '#64748b', margin: '0 0 8px', fontSize: 13 }}>{selected.email}</p>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ background: (TIER_COLOR[selected.tier] || '#64748b') + '18', color: TIER_COLOR[selected.tier] || '#64748b', padding: '3px 10px', borderRadius: 6, fontSize: 12, fontWeight: 700 }}>
                          {selected.tier}
                        </span>
                        <span style={{ background: (ROLE_CONFIG[selected.role]?.color || '#64748b') + '18', color: ROLE_CONFIG[selected.role]?.color || '#64748b', padding: '3px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                          {ROLE_CONFIG[selected.role]?.label || selected.role}
                        </span>
                        <span style={{ background: selected.isActive ? '#0d2e1a' : '#2e0d0d', color: selected.isActive ? '#22c55e' : '#ef4444', padding: '3px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>
                          {selected.isActive ? '● Actif' : '● Inactif'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {[
                      [t('admin.sup.member'), selected.createdAt ? new Date(selected.createdAt).toLocaleDateString('fr-FR') : '—'],
                      [t('admin.sup.lastLogin'), selected.lastLoginAt ? new Date(selected.lastLoginAt).toLocaleDateString('fr-FR') : '—'],
                      [t('admin.sup.totalLic'), userDetails?.licenses?.length ?? '—'],
                      [t('admin.sup.activeLic'), userDetails?.licenses?.filter(l => l.status === 'ACTIVE').length ?? '—'],
                    ].map(([label, val]) => (
                      <div key={label} style={{ background: '#0a0e1a', borderRadius: 8, padding: '10px 14px' }}>
                        <p style={{ color: '#475569', fontSize: 11, margin: '0 0 4px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>
                        <p style={{ color: 'white', fontWeight: 700, fontSize: 15, margin: 0 }}>{val}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions de support */}
                <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
                  <h3 style={{ color: 'white', fontSize: 14, margin: '0 0 14px', textTransform: 'uppercase', letterSpacing: '0.06em', color: '#94a3b8' }}>
                    ⚡ {t('admin.sup.actions')}
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <ActionButton icon="🔑" label={t('admin.sup.resetPwd')}  color="#6366f1" onClick={() => handleResetPassword(selected)} disabled={!!processing} />
                    <ActionButton icon="🔓" label={t('admin.sup.unlockAcc')} color="#10b981" onClick={() => handleUnlock(selected)} disabled={!!processing || selected.isActive} />
                    <ActionButton icon="📧" label={t('admin.sup.sendEmail')} color="#f59e0b" onClick={() => handleSendEmail(selected)} disabled={!!processing} />
                    <ActionButton
                      icon={selected.isActive ? '⛔' : '✅'}
                      label={selected.isActive ? 'Désactiver le compte' : 'Activer le compte'}
                      color={selected.isActive ? '#ef4444' : '#22c55e'}
                      onClick={() => handleToggleActive(selected)}
                      disabled={!!processing}
                    />
                  </div>
                  {processing && (
                    <p style={{ color: '#6366f1', fontSize: 12, margin: '12px 0 0', textAlign: 'center' }}>
                      ⏳ Traitement en cours...
                    </p>
                  )}
                </div>

                {/* Note interne */}
                <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
                  <h3 style={{ color: '#94a3b8', fontSize: 14, margin: '0 0 12px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    📝 {t('admin.sup.note')}
                  </h3>
                  <textarea
                    value={note || (notes[selected.id] || '')}
                    onChange={e => setNote(e.target.value)}
                    placeholder={t('admin.sup.notePlaceholder')}
                    rows={3}
                    style={{ width: '100%', padding: '10px 12px', background: '#0a0e1a', border: '1px solid #1e293b', borderRadius: 8, color: '#e2e8f0', fontSize: 13, fontFamily: 'inherit', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
                  />
                  <button
                    onClick={saveNote}
                    disabled={!note.trim()}
                    style={{ marginTop: 10, background: '#6366f1', color: 'white', border: 'none', borderRadius: 8, padding: '8px 20px', cursor: note.trim() ? 'pointer' : 'not-allowed', fontSize: 13, fontFamily: 'inherit', opacity: note.trim() ? 1 : 0.5 }}>
                    💾 {t('admin.sup.saveNote')}
                  </button>
                </div>

                {/* Licences de l'utilisateur */}
                {userDetails?.licenses?.length > 0 && (
                  <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
                    <h3 style={{ color: '#94a3b8', fontSize: 14, margin: '0 0 14px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      🔑 {t('admin.sup.licenses')} ({userDetails.licenses.length})
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {userDetails.licenses.slice(0, 10).map(l => (
                        <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#0a0e1a', borderRadius: 8, padding: '10px 14px' }}>
                          <code style={{ color: '#818cf8', fontSize: 11, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {l.licenseKey?.slice(0, 30)}…
                          </code>
                          <span style={{ color: TIER_COLOR[l.tier] || '#64748b', fontWeight: 700, fontSize: 11, flexShrink: 0 }}>{l.tier}</span>
                          <span style={{ color: STATUS_LICENSE[l.status] || '#64748b', fontSize: 11, fontWeight: 600, flexShrink: 0 }}>● {l.status}</span>
                        </div>
                      ))}
                      {userDetails.licenses.length > 10 && (
                        <p style={{ color: '#475569', fontSize: 12, margin: '4px 0 0', textAlign: 'center' }}>
                          + {userDetails.licenses.length - 10} autre(s)
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Historique des actions */}
                <div style={{ background: '#0f172a', border: '1px solid #1e293b', borderRadius: 12, padding: 20 }}>
                  <h3 style={{ color: '#94a3b8', fontSize: 14, margin: '0 0 14px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    📋 {t('admin.sup.history')}
                  </h3>
                  {(actionHistory[selected.id] || []).length === 0 ? (
                    <p style={{ color: '#334155', fontSize: 13 }}>{t('admin.sup.noHistory')}</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {(actionHistory[selected.id] || []).map((h, i) => (
                        <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', background: '#0a0e1a', borderRadius: 6, padding: '8px 12px' }}>
                          <span style={{ color: '#334155', fontSize: 11, whiteSpace: 'nowrap', flexShrink: 0 }}>{h.timestamp}</span>
                          <span style={{ color: '#94a3b8', fontSize: 12 }}>{h.text}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
