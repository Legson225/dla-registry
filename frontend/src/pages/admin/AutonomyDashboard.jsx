// src/pages/admin/AutonomyDashboard.jsx
// DLA Registry — Centre de Commandement Super Admin
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../../services/api';

const AGENTS = [
  { type: 'DIRECTOR', icon: '👔', name: 'Directeur IA',  color: '#d4a017', role: 'Coordination & Stratégie' },
  { type: 'CTO',      icon: '🔧', name: 'CTO IA',        color: '#6366f1', role: 'Technique & Sécurité' },
  { type: 'CFO',      icon: '💰', name: 'CFO IA',        color: '#10b981', role: 'Finance & Facturation' },
  { type: 'CSO',      icon: '🎯', name: 'CSO IA',        color: '#f59e0b', role: 'Support & Satisfaction' },
  { type: 'CMO',      icon: '📣', name: 'CMO IA',        color: '#ec4899', role: 'Marketing & Croissance' },
  { type: 'SECURITY', icon: '🔒', name: 'Agent Sécurité', color: '#ef4444', role: 'Protection & Audit' },
];

const PRIORITY_CONFIG = {
  CRITICAL: { color: '#ef4444', bg: '#ef444418', label: 'CRITIQUE',  dot: '🔴' },
  HIGH:     { color: '#f97316', bg: '#f9731618', label: 'HAUTE',     dot: '🟠' },
  MEDIUM:   { color: '#f59e0b', bg: '#f59e0b18', label: 'MOYENNE',   dot: '🟡' },
  LOW:      { color: '#10b981', bg: '#10b98118', label: 'BASSE',     dot: '🟢' },
};

const STATUS_CONFIG = {
  PENDING:   { color: '#f59e0b', label: 'En attente' },
  APPROVED:  { color: '#10b981', label: 'Approuvé' },
  REJECTED:  { color: '#ef4444', label: 'Rejeté' },
  COMPLETED: { color: '#6366f1', label: 'Exécuté' },
  EXECUTING: { color: '#60a5fa', label: 'En cours' },
  FAILED:    { color: '#dc2626', label: 'Échoué' },
  AUTO:      { color: '#94a3b8', label: 'Auto' },
};

export default function AutonomyDashboard() {
  const [status, setStatus]       = useState(null);
  const [decisions, setDecisions] = useState([]);
  const [pending, setPending]     = useState([]);
  const [stats, setStats]         = useState(null);
  const [loading, setLoading]     = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [triggerLoading, setTriggerLoading] = useState('');
  const [selectedDecision, setSelectedDecision] = useState(null);
  const [adminComment, setAdminComment] = useState('');
  const [actionLoading, setActionLoading] = useState('');
  const [filter, setFilter] = useState('ALL');
  const refreshRef = useRef(null);

  const load = async () => {
    try {
      const [s, d, p, st] = await Promise.all([
        api.get('/autonomy/status'),
        api.get('/autonomy/decisions?limit=100'),
        api.get('/autonomy/decisions/pending'),
        api.get('/autonomy/stats'),
      ]);
      setStatus(s.data.data);
      setDecisions(d.data.data.decisions);
      setPending(p.data.data.decisions);
      setStats(st.data.data);
    } catch (e) {
      console.error('Autonomy load error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    refreshRef.current = setInterval(load, 30000); // Refresh toutes les 30s
    return () => clearInterval(refreshRef.current);
  }, []);

  const triggerAgent = async (agent) => {
    setTriggerLoading(agent);
    try {
      await api.post(`/autonomy/trigger/${agent}`);
      setTimeout(load, 2000);
    } catch (e) { console.error(e); }
    finally { setTriggerLoading(''); }
  };

  const handleDecision = async (id, action) => {
    setActionLoading(action + id);
    try {
      await api.post(`/autonomy/decisions/${id}/${action}`, { comment: adminComment });
      setSelectedDecision(null);
      setAdminComment('');
      await load();
    } catch (e) { console.error(e); }
    finally { setActionLoading(''); }
  };

  const filteredDecisions = decisions.filter(d => filter === 'ALL' || d.status === filter);

  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#020818', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>🤖</div>
        <p style={{ color: '#64748b', fontFamily: 'sans-serif' }}>Chargement du Centre de Commandement IA...</p>
      </div>
    </div>
  );

  return (
    <div style={{ background: '#020818', minHeight: '100vh', fontFamily: "'Segoe UI', sans-serif", color: 'white' }}>

      {/* ── Header ── */}
      <div style={{ background: 'linear-gradient(135deg, #041230, #0a0f1e)', borderBottom: '1px solid #1e3a5f', padding: '0 32px' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 24 }}>🏛</span>
            <div>
              <span style={{ color: '#d4a017', fontWeight: 800, fontSize: 16 }}>DLA Registry</span>
              <span style={{ color: '#334155', margin: '0 8px' }}>·</span>
              <span style={{ color: '#64748b', fontSize: 13 }}>Centre de Commandement IA</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#064e3b22', border: '1px solid #065f4644', borderRadius: 20, padding: '4px 12px' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', animation: 'pulse 2s infinite' }} />
              <span style={{ color: '#34d399', fontSize: 12, fontWeight: 600 }}>AUTONOME</span>
            </div>
            {pending.length > 0 && (
              <div style={{ background: '#ef4444', color: 'white', borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 700 }}>
                ⏳ {pending.length} décision{pending.length > 1 ? 's' : ''} en attente
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '28px 32px' }}>

        {/* ── Métriques clés ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12, marginBottom: 28 }}>
          {[
            { label: 'Utilisateurs',  value: status?.metrics?.totalUsers || 0,     color: '#6366f1', icon: '👥' },
            { label: 'Licences',      value: status?.metrics?.activeLicenses || 0, color: '#f59e0b', icon: '🔑' },
            { label: 'Décisions/30j', value: stats?.total || 0,                    color: '#8b5cf6', icon: '🤖' },
            { label: 'En attente',    value: pending.length,                       color: pending.length > 0 ? '#ef4444' : '#10b981', icon: '⏳' },
            { label: 'Exécutées',     value: stats?.completed || 0,               color: '#10b981', icon: '✅' },
            { label: 'Uptime',        value: `${Math.floor((status?.uptime || 0) / 3600)}h`, color: '#06b6d4', icon: '⚡' },
          ].map(m => (
            <div key={m.label} style={{ background: '#0f172a', border: `1px solid ${m.color}22`, borderRadius: 10, padding: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 22 }}>{m.icon}</div>
              <div style={{ color: m.color, fontSize: 24, fontWeight: 800, margin: '6px 0' }}>{m.value}</div>
              <div style={{ color: '#475569', fontSize: 11 }}>{m.label}</div>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <div style={{ display: 'flex', gap: 2, background: '#0f172a', padding: 4, borderRadius: 10, width: 'fit-content', marginBottom: 24 }}>
          {[
            { id: 'overview',  label: '🏠 Vue d\'ensemble' },
            { id: 'decisions', label: `⚖️ Décisions${pending.length > 0 ? ` (${pending.length})` : ''}` },
            { id: 'agents',    label: '🤖 Agents IA' },
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              style={{ padding: '8px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13, fontFamily: 'sans-serif',
                background: activeTab === tab.id ? '#1e293b' : 'transparent',
                color:      activeTab === tab.id ? 'white' : '#64748b',
              }}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ══ TAB : VUE D'ENSEMBLE ══ */}
        {activeTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

            {/* Décisions en attente */}
            <div style={{ background: '#0f172a', borderRadius: 12, padding: 24, border: '1px solid #1e293b' }}>
              <h3 style={{ color: 'white', margin: '0 0 16px', fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>⏳</span> Décisions en attente d'approbation
                {pending.length > 0 && <span style={{ background: '#ef4444', color: 'white', borderRadius: 10, padding: '2px 8px', fontSize: 11 }}>{pending.length}</span>}
              </h3>
              {pending.length === 0 ? (
                <p style={{ color: '#10b981', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>✅ Aucune décision en attente</p>
              ) : (
                pending.slice(0, 5).map(d => {
                  const pConfig = PRIORITY_CONFIG[d.priority] || PRIORITY_CONFIG.MEDIUM;
                  return (
                    <div key={d.id} onClick={() => setSelectedDecision(d)}
                      style={{ background: '#1e293b', border: `1px solid ${pConfig.color}33`, borderRadius: 8, padding: 12, marginBottom: 8, cursor: 'pointer', transition: 'all 0.15s' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 14 }}>{pConfig.dot}</span>
                        <span style={{ color: pConfig.color, fontSize: 11, fontWeight: 700 }}>{pConfig.label}</span>
                        <span style={{ color: '#475569', fontSize: 11 }}>{d.agentName}</span>
                        <span style={{ marginLeft: 'auto', color: '#475569', fontSize: 11 }}>{new Date(d.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p style={{ color: 'white', fontSize: 13, margin: 0, fontWeight: 500 }}>{d.title}</p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Statistiques agents */}
            <div style={{ background: '#0f172a', borderRadius: 12, padding: 24, border: '1px solid #1e293b' }}>
              <h3 style={{ color: 'white', margin: '0 0 16px', fontSize: 14 }}>🤖 Activité des Agents IA (30 jours)</h3>
              {(stats?.byAgent || []).map(a => {
                const agent = AGENTS.find(ag => ag.type === a.agentType);
                const max   = Math.max(...(stats?.byAgent || []).map(x => parseInt(x.count) || 0), 1);
                const pct   = Math.round((parseInt(a.count) || 0) / max * 100);
                return (
                  <div key={a.agentType} style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ color: '#94a3b8', fontSize: 12 }}>{agent?.icon} {agent?.name || a.agentType}</span>
                      <span style={{ color: agent?.color || '#6366f1', fontSize: 12, fontWeight: 700 }}>{a.count} décisions</span>
                    </div>
                    <div style={{ background: '#1e293b', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: agent?.color || '#6366f1', borderRadius: 4, transition: 'width 0.5s' }} />
                    </div>
                  </div>
                );
              })}
              {(!stats?.byAgent || stats.byAgent.length === 0) && (
                <p style={{ color: '#475569', fontSize: 13, textAlign: 'center' }}>Aucune activité enregistrée</p>
              )}
            </div>
          </div>
        )}

        {/* ══ TAB : DÉCISIONS ══ */}
        {activeTab === 'decisions' && (
          <div>
            {/* Filtres */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
              {['ALL','PENDING','COMPLETED','APPROVED','REJECTED','AUTO','FAILED'].map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  style={{ padding: '5px 14px', borderRadius: 6, border: `1px solid ${filter === f ? '#6366f1' : '#334155'}`,
                    background: filter === f ? '#6366f118' : 'transparent',
                    color: filter === f ? '#818cf8' : '#64748b',
                    cursor: 'pointer', fontSize: 12, fontFamily: 'sans-serif' }}>
                  {STATUS_CONFIG[f]?.label || 'Toutes'}
                  {f === 'PENDING' && pending.length > 0 && (
                    <span style={{ marginLeft: 4, background: '#ef4444', color: 'white', borderRadius: 8, padding: '1px 5px', fontSize: 10 }}>{pending.length}</span>
                  )}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredDecisions.map(d => {
                const pConfig = PRIORITY_CONFIG[d.priority]  || PRIORITY_CONFIG.MEDIUM;
                const sConfig = STATUS_CONFIG[d.status]      || STATUS_CONFIG.AUTO;
                return (
                  <div key={d.id} onClick={() => setSelectedDecision(d)}
                    style={{ background: '#0f172a', border: `1px solid ${d.status === 'PENDING' ? pConfig.color + '44' : '#1e293b'}`, borderRadius: 10, padding: '14px 18px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 36, height: 36, borderRadius: '50%', background: pConfig.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                      {AGENTS.find(a => a.type === d.agentType)?.icon || '🤖'}
                    </div>
                    <div style={{ flex: 1, overflow: 'hidden' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                        <span style={{ color: 'white', fontSize: 13, fontWeight: 600 }}>{d.title}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ color: '#64748b', fontSize: 11 }}>{d.agentName}</span>
                        <span style={{ color: '#334155' }}>·</span>
                        <span style={{ color: '#64748b', fontSize: 11 }}>{d.category}</span>
                        <span style={{ color: '#334155' }}>·</span>
                        <span style={{ color: '#64748b', fontSize: 11 }}>{new Date(d.createdAt).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                      <span style={{ background: pConfig.bg, color: pConfig.color, padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>{pConfig.label}</span>
                      <span style={{ background: sConfig.color + '18', color: sConfig.color, padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>{sConfig.label}</span>
                    </div>
                  </div>
                );
              })}
              {filteredDecisions.length === 0 && (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#475569' }}>Aucune décision trouvée</div>
              )}
            </div>
          </div>
        )}

        {/* ══ TAB : AGENTS ══ */}
        {activeTab === 'agents' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {AGENTS.map(agent => (
              <div key={agent.type} style={{ background: '#0f172a', border: `1px solid ${agent.color}22`, borderRadius: 12, padding: 24 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: agent.color + '18', border: `2px solid ${agent.color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>
                    {agent.icon}
                  </div>
                  <div>
                    <p style={{ color: agent.color, fontWeight: 700, fontSize: 14, margin: 0 }}>{agent.name}</p>
                    <p style={{ color: '#64748b', fontSize: 12, margin: 0 }}>{agent.role}</p>
                  </div>
                  <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981' }} />
                    <span style={{ color: '#10b981', fontSize: 11 }}>Actif</span>
                  </div>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <p style={{ color: '#475569', fontSize: 11, margin: '0 0 4px' }}>Décisions ce mois</p>
                  <p style={{ color: 'white', fontSize: 20, fontWeight: 800, margin: 0 }}>
                    {(stats?.byAgent || []).find(a => a.agentType === agent.type)?.count || 0}
                  </p>
                </div>

                <button onClick={() => triggerAgent(agent.type)} disabled={triggerLoading === agent.type}
                  style={{ width: '100%', padding: '8px', borderRadius: 8, border: `1px solid ${agent.color}44`,
                    background: triggerLoading === agent.type ? agent.color + '18' : 'transparent',
                    color: agent.color, cursor: 'pointer', fontSize: 12, fontFamily: 'sans-serif',
                    opacity: triggerLoading === agent.type ? 0.7 : 1 }}>
                  {triggerLoading === agent.type ? '⏳ En cours...' : '▶ Déclencher manuellement'}
                </button>
              </div>
            ))}

            {/* Bouton rapport hebdo */}
            <div style={{ background: '#0f172a', border: '1px solid #d4a01722', borderRadius: 12, padding: 24, gridColumn: 'span 3' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <p style={{ color: '#d4a017', fontWeight: 700, fontSize: 14, margin: '0 0 4px' }}>📊 Rapport Super Admin</p>
                  <p style={{ color: '#64748b', fontSize: 12, margin: 0 }}>Envoyer immédiatement le rapport hebdomadaire complet par email</p>
                </div>
                <button onClick={() => triggerAgent('REPORT')} disabled={triggerLoading === 'REPORT'}
                  style={{ background: '#d4a017', color: '#000', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', fontWeight: 700, fontSize: 13, fontFamily: 'sans-serif' }}>
                  {triggerLoading === 'REPORT' ? '⏳ Envoi...' : '📧 Envoyer le rapport'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ══ Modal décision ══ */}
      {selectedDecision && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}
          onClick={(e) => e.target === e.currentTarget && setSelectedDecision(null)}>
          <div style={{ background: '#1e293b', borderRadius: 16, padding: 32, maxWidth: 600, width: '100%', maxHeight: '80vh', overflowY: 'auto' }}>
            {(() => {
              const pConfig = PRIORITY_CONFIG[selectedDecision.priority] || PRIORITY_CONFIG.MEDIUM;
              const sConfig = STATUS_CONFIG[selectedDecision.status]     || STATUS_CONFIG.AUTO;
              const agent   = AGENTS.find(a => a.type === selectedDecision.agentType);
              return <>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
                  <span style={{ fontSize: 28 }}>{agent?.icon || '🤖'}</span>
                  <div>
                    <p style={{ color: agent?.color || '#6366f1', fontSize: 12, margin: '0 0 2px', fontWeight: 600 }}>{selectedDecision.agentName} · {selectedDecision.category}</p>
                    <h2 style={{ color: 'white', fontSize: 18, margin: 0 }}>{selectedDecision.title}</h2>
                  </div>
                  <button onClick={() => setSelectedDecision(null)} style={{ marginLeft: 'auto', background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: 20 }}>✕</button>
                </div>

                <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                  <span style={{ background: pConfig.bg, color: pConfig.color, padding: '3px 10px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>{pConfig.dot} {pConfig.label}</span>
                  <span style={{ background: sConfig.color + '18', color: sConfig.color, padding: '3px 10px', borderRadius: 4, fontSize: 12, fontWeight: 600 }}>{sConfig.label}</span>
                  <span style={{ background: '#1e293b', color: '#64748b', padding: '3px 10px', borderRadius: 4, fontSize: 12, border: '1px solid #334155' }}>{selectedDecision.impact}</span>
                </div>

                <div style={{ background: '#0f172a', borderRadius: 8, padding: 16, marginBottom: 16 }}>
                  <p style={{ color: '#64748b', fontSize: 11, margin: '0 0 6px', textTransform: 'uppercase' }}>Description</p>
                  <p style={{ color: '#e2e8f0', fontSize: 13, lineHeight: 1.7, margin: 0 }}>{selectedDecision.description}</p>
                </div>

                {selectedDecision.reasoning && (
                  <div style={{ background: '#0f172a', borderRadius: 8, padding: 16, marginBottom: 16 }}>
                    <p style={{ color: '#64748b', fontSize: 11, margin: '0 0 6px', textTransform: 'uppercase' }}>Raisonnement de l'agent</p>
                    <p style={{ color: '#94a3b8', fontSize: 13, lineHeight: 1.7, margin: 0, fontStyle: 'italic' }}>{selectedDecision.reasoning}</p>
                  </div>
                )}

                {selectedDecision.status === 'PENDING' && (
                  <>
                    <textarea value={adminComment} onChange={e => setAdminComment(e.target.value)}
                      placeholder="Commentaire (optionnel)..."
                      style={{ width: '100%', background: '#0f172a', border: '1px solid #334155', borderRadius: 8, color: 'white', padding: 12, fontSize: 13, resize: 'none', outline: 'none', fontFamily: 'sans-serif', boxSizing: 'border-box', marginBottom: 12 }}
                      rows={2} />
                    <div style={{ display: 'flex', gap: 10 }}>
                      <button onClick={() => handleDecision(selectedDecision.id, 'approve')}
                        disabled={actionLoading === 'approve' + selectedDecision.id}
                        style={{ flex: 1, background: '#10b981', color: 'white', border: 'none', borderRadius: 8, padding: '12px', cursor: 'pointer', fontWeight: 700, fontSize: 14, fontFamily: 'sans-serif' }}>
                        ✅ Approuver & Exécuter
                      </button>
                      <button onClick={() => handleDecision(selectedDecision.id, 'reject')}
                        disabled={actionLoading === 'reject' + selectedDecision.id}
                        style={{ flex: 1, background: '#ef4444', color: 'white', border: 'none', borderRadius: 8, padding: '12px', cursor: 'pointer', fontWeight: 700, fontSize: 14, fontFamily: 'sans-serif' }}>
                        ❌ Rejeter
                      </button>
                    </div>
                  </>
                )}

                {selectedDecision.adminComment && (
                  <div style={{ background: '#1e3a5f22', border: '1px solid #1e3a5f', borderRadius: 8, padding: 12, marginTop: 12 }}>
                    <p style={{ color: '#60a5fa', fontSize: 12, margin: '0 0 4px' }}>Commentaire admin</p>
                    <p style={{ color: '#94a3b8', fontSize: 13, margin: 0 }}>{selectedDecision.adminComment}</p>
                  </div>
                )}
              </>;
            })()}
          </div>
        </div>
      )}

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
    </div>
  );
}
