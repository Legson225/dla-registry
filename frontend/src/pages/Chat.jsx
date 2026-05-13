import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Layout from '../components/Common/Layout';
import api from '../services/api';
import { v4 as uuidv4 } from 'uuid';

// ── Liste complète des agents ─────────────────────────────────
const AGENTS = [
  { type: 'SUPPORT',         icon: '🎯', label: 'Support',         color: '#6366f1' },
  { type: 'SALES',           icon: '💼', label: 'Commercial',      color: '#10b981' },
  { type: 'LICENSE_MANAGER', icon: '🔑', label: 'Licences',        color: '#f59e0b' },
  { type: 'ONBOARDING',      icon: '🚀', label: 'Onboarding',      color: '#06b6d4' },
  { type: 'EMAIL',           icon: '📧', label: 'Email',           color: '#8b5cf6' },
  { type: 'MARKETING',       icon: '📣', label: 'Marketing',       color: '#ec4899' },
  { type: 'ADVERTISING',     icon: '📢', label: 'Publicité',       color: '#f97316' },
  { type: 'SECURITY',        icon: '🔒', label: 'Sécurité',        color: '#ef4444' },
  { type: 'UPDATES',         icon: '🔄', label: 'Mises à Jour',    color: '#14b8a6' },
  { type: 'LEGAL',           icon: '⚖️', label: 'Juridique',       color: '#a78bfa' },
  { type: 'FINANCE',         icon: '💰', label: 'Finance',         color: '#84cc16' },
  { type: 'DEVOPS',          icon: '⚙️', label: 'DevOps',          color: '#64748b' },
  { type: 'COMPLIANCE',      icon: '📋', label: 'Conformité',      color: '#0ea5e9' },
  { type: 'GENERAL',         icon: '🤖', label: 'Général',         color: '#6366f1' },
];

const AGENT_GREETINGS = {
  SUPPORT:         'Bonjour ! Je suis votre agent Support. Comment puis-je vous aider avec vos problèmes techniques ?',
  SALES:           'Bonjour ! Je suis votre agent Commercial. Découvrons ensemble le plan idéal pour votre projet !',
  LICENSE_MANAGER: 'Bonjour ! Je suis votre Gestionnaire de Licences. Comment puis-je vous aider à gérer vos licences ?',
  ONBOARDING:      '🚀 Bienvenue sur DLA Registry ! Je suis votre guide de démarrage. Par où souhaitez-vous commencer ?',
  EMAIL:           'Bonjour ! Je suis votre agent Email. Je peux rédiger, optimiser et gérer toutes vos communications par email.',
  MARKETING:       'Bonjour ! Je suis votre agent Marketing. Construisons ensemble votre stratégie de croissance !',
  ADVERTISING:     'Bonjour ! Je suis votre agent Publicité. Créons des campagnes percutantes pour attirer vos développeurs !',
  SECURITY:        '🔒 Bonjour ! Je suis votre agent Sécurité. La protection de vos licences est ma priorité.',
  UPDATES:         'Bonjour ! Je suis votre agent Mises à Jour. Je vous tiens informé de toutes les nouveautés DLA Registry.',
  LEGAL:           '⚖️ Bonjour ! Je suis votre agent Juridique. Je peux vous informer sur les aspects légaux des licences logicielles.',
  FINANCE:         'Bonjour ! Je suis votre agent Finance. Optimisons ensemble la monétisation de vos logiciels !',
  DEVOPS:          'Bonjour ! Je suis votre agent DevOps. Comment puis-je vous aider à déployer ou configurer DLA Registry ?',
  COMPLIANCE:      'Bonjour ! Je suis votre agent Conformité. Je vous guide sur le RGPD, la protection des données et vos obligations légales.',
  GENERAL:         'Bonjour ! Je suis votre assistant général DLA Registry. Comment puis-je vous aider ?',
};

export default function Chat() {
  const { t } = useTranslation();
  const [activeAgent, setActiveAgent] = useState(AGENTS[0]);
  const [conversations, setConversations] = useState(() => {
    const init = {};
    AGENTS.forEach(a => {
      init[a.type] = [{ role: 'assistant', content: AGENT_GREETINGS[a.type] }];
    });
    return init;
  });
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(uuidv4());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const bottomRef = useRef(null);

  const messages = conversations[activeAgent.type] || [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeAgent]);

  const switchAgent = (agent) => {
    setActiveAgent(agent);
    setInput('');
  };

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');

    // Ajoute le message utilisateur
    setConversations(prev => ({
      ...prev,
      [activeAgent.type]: [...prev[activeAgent.type], { role: 'user', content: userMsg }],
    }));

    setLoading(true);
    try {
      const r = await api.post('/chat/message', {
        message: userMsg,
        sessionId,
        agentType: activeAgent.type,
      });
      const reply = r.data.data.message.content;
      setConversations(prev => ({
        ...prev,
        [activeAgent.type]: [...prev[activeAgent.type], { role: 'assistant', content: reply }],
      }));
    } catch {
      setConversations(prev => ({
        ...prev,
        [activeAgent.type]: [...prev[activeAgent.type], {
          role: 'assistant',
          content: `❌ ${activeAgent.icon} Agent indisponible. Réessayez dans quelques instants.`,
        }],
      }));
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setConversations(prev => ({
      ...prev,
      [activeAgent.type]: [{ role: 'assistant', content: AGENT_GREETINGS[activeAgent.type] }],
    }));
  };

  return (
    <Layout>
      <div style={{ display: 'flex', height: 'calc(100vh - 0px)', overflow: 'hidden' }}>

        {/* ── Sidebar Agents ── */}
        <div style={{
          width: sidebarOpen ? '220px' : '56px',
          background: '#0f172a',
          borderRight: '1px solid #1e3a5f',
          display: 'flex', flexDirection: 'column',
          transition: 'width 0.2s', flexShrink: 0, overflow: 'hidden',
        }}>
          {/* Header sidebar */}
          <div style={{ padding: '14px 10px', borderBottom: '1px solid #1e3a5f', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {sidebarOpen && <span style={{ color: '#64748b', fontSize: '11px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Agents IA</span>}
            <button onClick={() => setSidebarOpen(!sidebarOpen)}
              style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', fontSize: '16px', padding: '2px' }}>
              {sidebarOpen ? '◀' : '▶'}
            </button>
          </div>

          {/* Liste agents */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px 6px' }}>
            {AGENTS.map(agent => {
              const isActive = activeAgent.type === agent.type;
              const hasMessages = (conversations[agent.type]?.length || 0) > 1;
              return (
                <button key={agent.type} onClick={() => switchAgent(agent)}
                  title={agent.label}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center',
                    gap: '10px', padding: '9px 8px', borderRadius: '8px',
                    marginBottom: '2px', border: 'none', cursor: 'pointer',
                    background: isActive ? `${agent.color}22` : 'transparent',
                    borderLeft: isActive ? `3px solid ${agent.color}` : '3px solid transparent',
                    transition: 'all 0.15s',
                  }}>
                  <span style={{ fontSize: '18px', flexShrink: 0 }}>{agent.icon}</span>
                  {sidebarOpen && (
                    <div style={{ flex: 1, textAlign: 'left', overflow: 'hidden' }}>
                      <span style={{ color: isActive ? agent.color : '#94a3b8', fontSize: '12px', fontWeight: isActive ? '600' : '400', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {agent.label}
                      </span>
                    </div>
                  )}
                  {hasMessages && sidebarOpen && (
                    <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: agent.color, flexShrink: 0 }} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Zone de chat ── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

          {/* Header chat */}
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #1e293b', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#0f172a', flexShrink: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: `${activeAgent.color}22`, border: `2px solid ${activeAgent.color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px' }}>
                {activeAgent.icon}
              </div>
              <div>
                <p style={{ color: 'white', margin: 0, fontWeight: '600', fontSize: '14px' }}>
                  Agent {activeAgent.label}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
                  <span style={{ color: '#64748b', fontSize: '11px' }}>En ligne · DLA Registry v2.2.9</span>
                </div>
              </div>
            </div>
            <button onClick={clearChat}
              style={{ background: 'transparent', border: '1px solid #334155', color: '#64748b', borderRadius: '6px', padding: '5px 12px', cursor: 'pointer', fontSize: '12px' }}>
              🗑 Effacer
            </button>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px', background: '#0a0f1e' }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', gap: '10px', alignItems: 'flex-end' }}>
                {m.role === 'assistant' && (
                  <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: `${activeAgent.color}22`, border: `1px solid ${activeAgent.color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', flexShrink: 0 }}>
                    {activeAgent.icon}
                  </div>
                )}
                <div style={{
                  maxWidth: '72%', padding: '12px 16px',
                  borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                  background: m.role === 'user' ? activeAgent.color : '#1e293b',
                  color: 'white', fontSize: '14px', lineHeight: '1.6',
                  whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                  boxShadow: m.role === 'user' ? `0 4px 12px ${activeAgent.color}44` : '0 2px 8px rgba(0,0,0,0.3)',
                }}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px' }}>
                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: `${activeAgent.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>
                  {activeAgent.icon}
                </div>
                <div style={{ padding: '12px 18px', borderRadius: '16px 16px 16px 4px', background: '#1e293b' }}>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} style={{
                        width: '6px', height: '6px', borderRadius: '50%',
                        background: activeAgent.color,
                        animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                        opacity: 0.7,
                      }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions rapides */}
          <div style={{ padding: '8px 16px', background: '#0a0f1e', display: 'flex', gap: '6px', flexWrap: 'wrap', borderTop: '1px solid #1e293b' }}>
            {getSuggestions(activeAgent.type).map((s, i) => (
              <button key={i} onClick={() => setInput(s)}
                style={{ background: '#1e293b', color: '#64748b', border: '1px solid #334155', borderRadius: '12px', padding: '4px 10px', cursor: 'pointer', fontSize: '11px', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.color = 'white'; e.currentTarget.style.borderColor = activeAgent.color; }}
                onMouseLeave={e => { e.currentTarget.style.color = '#64748b'; e.currentTarget.style.borderColor = '#334155'; }}>
                {s}
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={{ padding: '12px 16px', background: '#0f172a', borderTop: '1px solid #1e293b', display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={`Message à l'agent ${activeAgent.label}... (Entrée pour envoyer)`}
              rows={1}
              style={{
                flex: 1, padding: '10px 14px',
                background: '#1e293b', border: `1px solid ${input ? activeAgent.color + '66' : '#334155'}`,
                borderRadius: '10px', color: 'white', fontSize: '14px',
                resize: 'none', outline: 'none', lineHeight: '1.5',
                transition: 'border-color 0.2s',
                fontFamily: 'inherit',
              }}
            />
            <button onClick={send} disabled={loading || !input.trim()}
              style={{
                background: activeAgent.color, color: 'white', border: 'none',
                borderRadius: '10px', padding: '10px 18px', cursor: 'pointer',
                fontWeight: '600', fontSize: '14px', flexShrink: 0,
                opacity: (!input.trim() || loading) ? 0.5 : 1,
                transition: 'opacity 0.2s',
              }}>
              ➤
            </button>
          </div>
        </div>

        {/* CSS animation pour les points de chargement */}
        <style>{`
          @keyframes pulse {
            0%, 100% { transform: scale(0.8); opacity: 0.4; }
            50% { transform: scale(1.2); opacity: 1; }
          }
        `}</style>
      </div>
    </Layout>
  );
}

// Suggestions rapides par agent
function getSuggestions(agentType) {
  const s = {
    SUPPORT:         ['Comment créer une licence ?', 'Erreur 401 sur mon API', 'Comment intégrer le SDK ?'],
    SALES:           ['Comparer les plans', 'Avantages ENTERPRISE', 'Essai gratuit ?'],
    LICENSE_MANAGER: ['Créer une licence PREMIUM', 'Comment valider une licence ?', 'Révocation automatique'],
    ONBOARDING:      ['Démarrer avec DLA Registry', 'Intégration Node.js', 'Mon premier test'],
    EMAIL:           ['Email de bienvenue', 'Notification expiration', 'Newsletter développeurs'],
    MARKETING:       ['Stratégie de lancement', 'Contenu pour Dev.to', 'Cibler les startups africaines'],
    ADVERTISING:     ['Google Ads pour développeurs', 'Budget LinkedIn Ads', 'Mots-clés LMaaS'],
    SECURITY:        ['Sécuriser mes clés API', 'Détecter les fraudes', 'Audit de sécurité'],
    UPDATES:         ['Nouveautés v2.2.9', 'Migrer depuis v2.1', 'Roadmap v3.0'],
    LEGAL:           ['Rédiger un EULA', 'Conformité RGPD', 'Licence open-source compatible'],
    FINANCE:         ['Modèle freemium', 'Calculer mon MRR', 'TVA logiciels EU'],
    DEVOPS:          ['Déployer sur Railway', 'Configuration Docker', 'Backup PostgreSQL'],
    COMPLIANCE:      ['Conformité RGPD', 'Politique de données', 'Obligations marchés africains'],
    GENERAL:         ['Présenter DLA Registry', 'Comment ça marche ?', 'Prix et plans'],
  };
  return s[agentType] || s.GENERAL;
}
