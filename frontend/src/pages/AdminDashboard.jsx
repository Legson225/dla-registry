// src/pages/AdminDashboard.jsx — DLA Registry v2.2.9
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../services/api';

const BackButton = ({ onClick, label }) => (
  <button onClick={onClick}
    style={{ display:'flex',alignItems:'center',gap:6,background:'transparent',border:'1px solid #334155',borderRadius:8,color:'#94a3b8',padding:'6px 14px',cursor:'pointer',fontSize:13,fontFamily:'sans-serif',marginBottom:20 }}
    onMouseEnter={e=>{e.currentTarget.style.borderColor='#6366f1';e.currentTarget.style.color='white'}}
    onMouseLeave={e=>{e.currentTarget.style.borderColor='#334155';e.currentTarget.style.color='#94a3b8'}}>
    ← {label}
  </button>
);

const Card = ({ children, style={} }) => (
  <div style={{ background:'#0f172a',border:'1px solid #1e293b',borderRadius:12,padding:24,...style }}>{children}</div>
);

const SectionTitle = ({ icon, title, sub }) => (
  <div style={{ marginBottom:20 }}>
    <h2 style={{ color:'white',fontSize:18,margin:0 }}>{icon} {title}</h2>
    {sub && <p style={{ color:'#475569',fontSize:13,margin:'4px 0 0' }}>{sub}</p>}
  </div>
);

// ══ VUE PRINCIPALE ══
function OverviewView({ navigate, stats, pending, agentOverride, t }) {
  const navCards = [
    { icon:'⚖️', label:t('admin.nav.aiDecisions'),     desc:t('admin.nav.aiDecisionsDesc'),   path:'/admin/autonomy',  color:'#6366f1', external:true },
    { icon:'👥', label:t('admin.nav.users'),            desc:t('admin.nav.usersDesc'),         view:'users',            color:'#f59e0b' },
    { icon:'🎖️', label:t('admin.nav.promote'),          desc:t('admin.nav.promoteDesc'),       view:'promote',          color:'#ec4899' },
    { icon:'🔑', label:t('admin.nav.licensesMgmt'),     desc:t('admin.nav.licensesMgmtDesc'), path:'/admin/licenses',  color:'#10b981', external:true },
    { icon:'💰', label:t('admin.nav.finances'),          desc:t('admin.nav.financesDesc'),     path:'/admin/finances',  color:'#d4a017', external:true },
    { icon:'🎧', label:t('admin.nav.support'),           desc:t('admin.nav.supportDesc'),      path:'/admin/support',   color:'#a78bfa', external:true },
    { icon:'🔧', label:t('admin.nav.override'),          desc:t('admin.nav.overrideDesc'),     view:'override',         color:agentOverride?'#ef4444':'#94a3b8' },
    { icon:'👤', label:t('admin.nav.profile'),           desc:t('admin.nav.profileDesc'),      view:'profile',          color:'#10b981' },
    { icon:'📊', label:t('admin.nav.report'),            desc:t('admin.nav.reportDesc'),       view:'report',           color:'#d4a017' },
  ];

  return (
    <div>
      {/* Carte Centre de commandement IA */}
      <div onClick={() => navigate('/admin/autonomy')}
        style={{ background:'linear-gradient(135deg,#020818,#041230)',border:`1px solid ${pending>0?'#ef444444':'#1e3a5f'}`,borderRadius:14,padding:'20px 24px',marginBottom:24,cursor:'pointer',display:'flex',alignItems:'center',gap:16 }}
        onMouseEnter={e=>e.currentTarget.style.borderColor='#6366f1'}
        onMouseLeave={e=>e.currentTarget.style.borderColor=pending>0?'#ef444444':'#1e3a5f'}>
        <div style={{ fontSize:40 }}>🤖</div>
        <div style={{ flex:1 }}>
          <div style={{ display:'flex',alignItems:'center',gap:10,marginBottom:4 }}>
            <span style={{ color:'#d4a017',fontWeight:800,fontSize:16 }}>{t('admin.command')}</span>
            <span style={{ background:agentOverride?'#ef444418':'#064e3b22',border:`1px solid ${agentOverride?'#ef444444':'#065f4644'}`,color:agentOverride?'#fca5a5':'#34d399',fontSize:11,padding:'2px 8px',borderRadius:10,fontWeight:600 }}>
              {agentOverride ? t('admin.override') : t('admin.autonomous')}
            </span>
            {pending > 0 && <span style={{ background:'#ef4444',color:'white',fontSize:11,padding:'2px 8px',borderRadius:10,fontWeight:700 }}>⏳ {pending} {t('admin.pending')}</span>}
          </div>
          <p style={{ color:'#64748b',margin:0,fontSize:13 }}>{t('admin.commandDesc')}</p>
        </div>
        <div style={{ color:'#334155',fontSize:20 }}>→</div>
      </div>

      {/* Stats */}
      <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:14,marginBottom:24 }}>
        {[
          { icon:'👥', label:t('admin.users'),    value:stats?.users??'…',   color:'#6366f1' },
          { icon:'🔑', label:t('admin.licenses'), value:stats?.licenses??'…',color:'#f59e0b' },
          { icon:'🤖', label:t('admin.aiAgents'), value:'5',                  color:'#10b981', sub:'24h/24' },
          { icon:'⚖️', label:t('admin.pending'),  value:pending,              color:pending>0?'#ef4444':'#64748b' },
        ].map(m=>(
          <Card key={m.label} style={{ border:`1px solid ${m.color}22`,textAlign:'center' }}>
            <div style={{ fontSize:22,marginBottom:6 }}>{m.icon}</div>
            <div style={{ color:m.color,fontSize:26,fontWeight:800 }}>{m.value}</div>
            <div style={{ color:'#64748b',fontSize:11,marginTop:2 }}>{m.label}</div>
            {m.sub && <div style={{ color:'#475569',fontSize:10 }}>{m.sub}</div>}
          </Card>
        ))}
      </div>

      {/* Grille de navigation */}
      <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12 }}>
        {navCards.map(item=>(
          <div key={item.label}
            onClick={()=>item.external ? navigate(item.path) : navigate(`/admin?view=${item.view}`)}
            style={{ background:'#0f172a',border:`1px solid ${item.color}22`,borderRadius:10,padding:18,cursor:'pointer',transition:'border-color 0.2s' }}
            onMouseEnter={e=>e.currentTarget.style.borderColor=item.color+'66'}
            onMouseLeave={e=>e.currentTarget.style.borderColor=item.color+'22'}>
            <div style={{ fontSize:24,marginBottom:8 }}>{item.icon}</div>
            <p style={{ color:'white',fontWeight:600,margin:'0 0 4px',fontSize:14 }}>{item.label}</p>
            <p style={{ color:'#64748b',margin:0,fontSize:12 }}>{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ══ VUE PROFIL ══
function ProfileView({ onBack, user, t }) {
  const [pw, setPw] = useState({ currentPassword:'',newPassword:'' });
  const [msg, setMsg] = useState(null);

  const changePassword = async () => {
    try {
      await api.put('/auth/change-password', pw);
      setMsg({ ok:true, text:'✅ Mot de passe modifié' });
      setPw({ currentPassword:'',newPassword:'' });
    } catch(e) {
      setMsg({ ok:false, text:'❌ '+(e.response?.data?.error?.message||t('common.error')) });
    }
    setTimeout(()=>setMsg(null),4000);
  };

  return (
    <div>
      <BackButton onClick={onBack} label={t('admin.back')} />
      <SectionTitle icon="👤" title="Profil Super Administrateur" sub="Vos informations et sécurité de compte"/>
      <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:20 }}>
        <Card>
          <h3 style={{ color:'#d4a017',margin:'0 0 18px',fontSize:13,textTransform:'uppercase',letterSpacing:'0.08em' }}>Informations</h3>
          {[[t('auth.firstName'),user?.firstName],[t('auth.lastName'),user?.lastName],[t('auth.email'),user?.email],['Rôle',user?.role],[t('licenses.tier'),user?.tier],
            ['Membre depuis',user?.createdAt?new Date(user.createdAt).toLocaleDateString('fr-FR'):'—']
          ].map(([l,v])=>(
            <div key={l} style={{ display:'flex',justifyContent:'space-between',padding:'10px 0',borderBottom:'1px solid #1e293b' }}>
              <span style={{ color:'#64748b',fontSize:13 }}>{l}</span>
              <span style={{ color:'white',fontSize:13,fontWeight:500 }}>{v||'—'}</span>
            </div>
          ))}
          <div style={{ marginTop:16,background:'#064e3b22',border:'1px solid #065f4644',borderRadius:8,padding:'10px 14px' }}>
            <p style={{ color:'#34d399',fontSize:12,margin:0 }}>🛡️ Accès total à la plateforme et aux Agents IA.</p>
          </div>
        </Card>
        <Card>
          <h3 style={{ color:'#6366f1',margin:'0 0 18px',fontSize:13,textTransform:'uppercase',letterSpacing:'0.08em' }}>Sécurité</h3>
          {msg && <div style={{ background:msg.ok?'#064e3b':'#7f1d1d',color:'white',padding:'10px 14px',borderRadius:6,marginBottom:14,fontSize:13 }}>{msg.text}</div>}
          {[['Mot de passe actuel','currentPassword'],['Nouveau mot de passe','newPassword']].map(([label,key])=>(
            <div key={key} style={{ marginBottom:14 }}>
              <label style={{ color:'#94a3b8',fontSize:13,display:'block',marginBottom:6 }}>{label}</label>
              <input type="password" value={pw[key]} onChange={e=>setPw({...pw,[key]:e.target.value})}
                style={{ width:'100%',padding:'10px 12px',background:'#1e293b',border:'1px solid #334155',borderRadius:8,color:'white',boxSizing:'border-box',outline:'none' }}/>
            </div>
          ))}
          <button onClick={changePassword} disabled={!pw.currentPassword||!pw.newPassword}
            style={{ background:'#6366f1',color:'white',border:'none',borderRadius:8,padding:'10px 24px',cursor:'pointer',fontWeight:600,fontSize:14,fontFamily:'sans-serif',opacity:(!pw.currentPassword||!pw.newPassword)?0.5:1 }}>
            {t('settings.changePassword')}
          </button>
        </Card>
      </div>
    </div>
  );
}

// ══ VUE PROMOTION ══
function PromoteView({ onBack, t }) {
  const [users,setUsers]       = useState([]);
  const [search,setSearch]     = useState('');
  const [loading,setLoading]   = useState(true);
  const [msg,setMsg]           = useState(null);
  const [confirming,setConfirm]= useState(null);

  useEffect(()=>{ api.get('/admin/users?limit=200').then(r=>setUsers(r.data?.data?.users||[])).catch(()=>{}).finally(()=>setLoading(false)); },[]);

  const promote = async (userId, newRole) => {
    try {
      await api.put(`/admin/users/${userId}/role`,{ role:newRole });
      setUsers(prev=>prev.map(u=>u.id===userId?{...u,role:newRole}:u));
      setMsg({ ok:true, text:`✅ Utilisateur promu au rang ${newRole}` });
      setConfirm(null);
    } catch(e) { setMsg({ ok:false, text:'❌ '+(e.response?.data?.error?.message||t('common.error')) }); }
    setTimeout(()=>setMsg(null),4000);
  };

  const ROLE = { SUPER_ADMIN:{color:'#d4a017',label:'👑 Super Admin'}, ADMIN:{color:'#6366f1',label:'🛡️ Admin'}, USER:{color:'#64748b',label:'👤 Utilisateur'} };
  const filtered = users.filter(u=>
    (u.email||'').toLowerCase().includes(search.toLowerCase())||
    (u.firstName||'').toLowerCase().includes(search.toLowerCase())||
    (u.lastName||'').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <BackButton onClick={onBack} label={t('admin.back')} />
      <SectionTitle icon="🎖️" title={t('admin.nav.promote')} sub={t('admin.nav.promoteDesc')+' — Les Agents IA continuent normalement.'}/>
      {msg && <div style={{ background:msg.ok?'#064e3b':'#7f1d1d',color:'white',padding:'12px 16px',borderRadius:8,marginBottom:16,fontSize:13 }}>{msg.text}</div>}
      <div style={{ background:'#78350f22',border:'1px solid #f59e0b33',borderRadius:8,padding:'12px 16px',marginBottom:16 }}>
        <p style={{ color:'#fbbf24',fontSize:13,margin:0 }}>⚠️ Un SUPER_ADMIN a accès au Centre IA et aux décisions stratégiques. Les Agents IA ne sont pas affectés.</p>
      </div>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder={`🔍 ${t('admin.sup.search')}`}
        style={{ width:'100%',padding:'10px 14px',background:'#0f172a',border:'1px solid #334155',borderRadius:8,color:'white',fontSize:14,marginBottom:14,boxSizing:'border-box',outline:'none',fontFamily:'sans-serif' }}/>
      {loading ? <p style={{ color:'#64748b' }}>{t('admin.loading')}</p> : (
        <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
          {filtered.map(u=>{
            const rc = ROLE[u.role]||ROLE.USER;
            const isConfirming = confirming===u.id;
            const toSuper = u.role!=='SUPER_ADMIN';
            return (
              <div key={u.id} style={{ background:'#0f172a',border:'1px solid #1e293b',borderRadius:10,padding:'14px 18px',display:'flex',alignItems:'center',gap:14 }}>
                <div style={{ width:38,height:38,borderRadius:'50%',background:'#1e293b',border:`1px solid ${rc.color}44`,display:'flex',alignItems:'center',justifyContent:'center',color:rc.color,fontWeight:700,fontSize:16,flexShrink:0 }}>
                  {(u.firstName||'?')[0].toUpperCase()}
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ color:'white',fontWeight:600,margin:'0 0 2px',fontSize:14 }}>{u.firstName} {u.lastName}</p>
                  <p style={{ color:'#64748b',margin:0,fontSize:12 }}>{u.email}</p>
                </div>
                <span style={{ background:rc.color+'18',color:rc.color,padding:'3px 10px',borderRadius:6,fontSize:12,fontWeight:600 }}>{rc.label}</span>
                {isConfirming ? (
                  <div style={{ display:'flex',gap:6 }}>
                    <button onClick={()=>promote(u.id,toSuper?'SUPER_ADMIN':'USER')}
                      style={{ background:toSuper?'#d4a017':'#ef4444',color:toSuper?'#000':'white',border:'none',borderRadius:6,padding:'6px 14px',cursor:'pointer',fontSize:12,fontFamily:'sans-serif',fontWeight:700 }}>
                      ✓ {t('admin.confirm')}
                    </button>
                    <button onClick={()=>setConfirm(null)} style={{ background:'#334155',color:'white',border:'none',borderRadius:6,padding:'6px 12px',cursor:'pointer',fontSize:12,fontFamily:'sans-serif' }}>{t('admin.cancel')}</button>
                  </div>
                ) : (
                  <button onClick={()=>setConfirm(u.id)}
                    style={{ background:toSuper?'#d4a01718':'#ef444418',color:toSuper?'#d4a017':'#fca5a5',border:`1px solid ${toSuper?'#d4a01744':'#ef444444'}`,borderRadius:6,padding:'6px 14px',cursor:'pointer',fontSize:12,fontFamily:'sans-serif',fontWeight:600 }}>
                    {toSuper?'▲ Promouvoir':'▼ Rétrograder'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ══ VUE REPRISE EN MAIN ══
function OverrideView({ onBack, agentOverride, onToggleOverride, t }) {
  const [states,setStates] = useState({ DIRECTOR:true,CTO:true,CFO:true,CSO:true,CMO:true });
  const [global,setGlobal] = useState(agentOverride);
  const [msg,setMsg]       = useState(null);

  const AGENTS = [
    { type:'DIRECTOR',icon:'👔',name:'Directeur IA', color:'#d4a017',desc:'Coordination & rapports quotidiens' },
    { type:'CTO',     icon:'🔧',name:'CTO IA',       color:'#6366f1',desc:'Sécurité et surveillance technique' },
    { type:'CFO',     icon:'💰',name:'CFO IA',       color:'#10b981',desc:'Finance, revenus, facturation' },
    { type:'CSO',     icon:'🎯',name:'CSO IA',       color:'#f59e0b',desc:'Support client et satisfaction' },
    { type:'CMO',     icon:'📣',name:'CMO IA',       color:'#ec4899',desc:'Marketing, croissance, campagnes' },
  ];

  const toggleGlobal = () => {
    const newVal = !global;
    setGlobal(newVal);
    setStates({ DIRECTOR:!newVal,CTO:!newVal,CFO:!newVal,CSO:!newVal,CMO:!newVal });
    onToggleOverride(newVal);
    setMsg({ type:newVal?'warn':'ok', text:newVal
      ? '⚠️ Reprise en main totale — Tous les agents sont suspendus. Contrôle manuel activé.'
      : '✅ Autonomie restaurée — Les 5 agents IA reprennent leur fonctionnement normal.' });
    setTimeout(()=>setMsg(null),6000);
  };

  const toggleAgent = (type) => {
    if (global) return;
    const newVal = !states[type];
    setStates(prev=>({...prev,[type]:newVal}));
    setMsg({ type:newVal?'ok':'warn', text:`${newVal?'▶️':'⏸️'} Agent ${type} ${newVal?'réactivé':'suspendu'} — Les autres agents continuent normalement.` });
    setTimeout(()=>setMsg(null),4000);
  };

  return (
    <div>
      <BackButton onClick={onBack} label={t('admin.back')} />
      <SectionTitle icon="🔧" title={t('admin.nav.override')} sub="Suspendez un ou tous les agents IA sans affecter les données ni les utilisateurs."/>
      {msg && (
        <div style={{ background:msg.type==='ok'?'#064e3b':msg.type==='warn'?'#78350f':'#7f1d1d',color:'white',padding:'12px 16px',borderRadius:8,marginBottom:20,fontSize:13 }}>
          {msg.text}
        </div>
      )}

      <div style={{ background:global?'#ef444418':'#0f172a',border:`2px solid ${global?'#ef4444':'#334155'}`,borderRadius:12,padding:24,marginBottom:24 }}>
        <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',gap:16 }}>
          <div>
            <h3 style={{ color:global?'#fca5a5':'white',margin:'0 0 6px',fontSize:15 }}>
              {global ? `⚠️ ${t('admin.override')} ACTIVE` : `🤖 Mode Autonome IA — ACTIF`}
            </h3>
            <p style={{ color:'#64748b',margin:0,fontSize:13 }}>
              {global ? 'Agents IA suspendus — contrôle manuel activé.' : 'Les 5 agents gèrent la plateforme en autonomie 24h/24.'}
            </p>
          </div>
          <button onClick={toggleGlobal}
            style={{ background:global?'#10b981':'#ef4444',color:'white',border:'none',borderRadius:10,padding:'12px 20px',cursor:'pointer',fontWeight:700,fontSize:13,fontFamily:'sans-serif',flexShrink:0 }}>
            {global ? '▶ Restaurer l\'autonomie' : '⏸ Reprendre le contrôle total'}
          </button>
        </div>
      </div>

      <p style={{ color:'#475569',fontSize:12,margin:'0 0 12px',textTransform:'uppercase',letterSpacing:'0.08em' }}>Contrôle individuel par agent</p>
      <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
        {AGENTS.map(a=>{
          const active = states[a.type];
          return (
            <div key={a.type} style={{ background:'#0f172a',border:`1px solid ${active?a.color+'33':'#334155'}`,borderRadius:10,padding:'14px 20px',display:'flex',alignItems:'center',gap:14,opacity:global?0.5:1 }}>
              <div style={{ width:40,height:40,borderRadius:'50%',background:active?a.color+'18':'#1e293b',border:`2px solid ${active?a.color+'66':'#334155'}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:20,flexShrink:0 }}>
                {a.icon}
              </div>
              <div style={{ flex:1 }}>
                <p style={{ color:active?'white':'#475569',fontWeight:600,margin:'0 0 2px',fontSize:14 }}>{a.name}</p>
                <p style={{ color:'#475569',margin:0,fontSize:12 }}>{a.desc}</p>
              </div>
              <span style={{ color:active?'#10b981':'#ef4444',fontSize:12,fontWeight:600 }}>{active?'● Actif':'● Suspendu'}</span>
              <button onClick={()=>toggleAgent(a.type)} disabled={global}
                style={{ background:active?'#ef444418':'#064e3b22',color:active?'#fca5a5':'#34d399',border:`1px solid ${active?'#ef444444':'#065f4644'}`,borderRadius:6,padding:'6px 14px',cursor:global?'not-allowed':'pointer',fontSize:12,fontFamily:'sans-serif',fontWeight:600 }}>
                {active?'⏸ Suspendre':'▶ Réactiver'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ══ VUE UTILISATEURS ══
function UsersView({ onBack, t }) {
  const [users,setUsers]     = useState([]);
  const [loading,setLoading] = useState(true);
  useEffect(()=>{ api.get('/admin/users?limit=100').then(r=>setUsers(r.data?.data?.users||[])).catch(()=>{}).finally(()=>setLoading(false)); },[]);
  const TC = { FREE:'#64748b',PREMIUM:'#6366f1',ENTERPRISE:'#f59e0b',LIFETIME:'#d4a017' };
  const RC = { SUPER_ADMIN:'#d4a017',ADMIN:'#6366f1',USER:'#64748b' };
  return (
    <div>
      <BackButton onClick={onBack} label={t('admin.back')} />
      <SectionTitle icon="👥" title={t('admin.nav.users')} sub={`${users.length} comptes`}/>
      {loading ? <p style={{ color:'#64748b' }}>{t('admin.loading')}</p> : (
        <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
          {users.map(u=>(
            <div key={u.id} style={{ background:'#0f172a',border:'1px solid #1e293b',borderRadius:10,padding:'14px 18px',display:'flex',alignItems:'center',gap:14 }}>
              <div style={{ width:36,height:36,borderRadius:'50%',background:'#1e293b',border:'1px solid #334155',display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontWeight:700,fontSize:14 }}>
                {(u.firstName||'?')[0].toUpperCase()}
              </div>
              <div style={{ flex:1 }}>
                <p style={{ color:'white',fontWeight:600,margin:'0 0 2px',fontSize:14 }}>{u.firstName} {u.lastName}</p>
                <p style={{ color:'#64748b',margin:0,fontSize:12 }}>{u.email}</p>
              </div>
              <span style={{ background:(TC[u.tier]||'#64748b')+'18',color:TC[u.tier]||'#64748b',padding:'2px 8px',borderRadius:4,fontSize:11,fontWeight:600 }}>{u.tier}</span>
              <span style={{ background:(RC[u.role]||'#64748b')+'18',color:RC[u.role]||'#64748b',padding:'2px 8px',borderRadius:4,fontSize:11,fontWeight:600 }}>{u.role}</span>
              <span style={{ color:u.isActive?'#10b981':'#ef4444',fontSize:11 }}>{u.isActive?'● Actif':'● Inactif'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══ VUE RAPPORT ══
function ReportView({ onBack, t }) {
  const [sending,setSending] = useState(false);
  const [msg,setMsg]         = useState(null);
  const send = async()=>{ setSending(true); try{ await api.post('/autonomy/trigger/REPORT'); setMsg({ok:true,text:'✅ Rapport envoyé à djolo@djologbaha.com'}); }catch(e){ setMsg({ok:false,text:'❌ '+(e.response?.data?.error?.message||t('common.error'))}); } setSending(false); setTimeout(()=>setMsg(null),5000); };
  return (
    <div>
      <BackButton onClick={onBack} label={t('admin.back')} />
      <SectionTitle icon="📊" title={t('admin.nav.report')} sub={t('admin.nav.reportDesc')}/>
      {msg && <div style={{ background:msg.ok?'#064e3b':'#7f1d1d',color:'white',padding:'12px 16px',borderRadius:8,marginBottom:20,fontSize:13 }}>{msg.text}</div>}
      <Card style={{ maxWidth:480 }}>
        <p style={{ color:'#94a3b8',fontSize:14,lineHeight:1.7,margin:'0 0 20px' }}>
          Inclus : utilisateurs actifs, licences, MRR estimé, activité des Agents IA et décisions. Envoyé à <strong style={{ color:'white' }}>djolo@djologbaha.com</strong>.
        </p>
        <button onClick={send} disabled={sending}
          style={{ background:'#d4a017',color:'#000',border:'none',borderRadius:8,padding:'12px 28px',cursor:sending?'not-allowed':'pointer',fontWeight:700,fontSize:14,fontFamily:'sans-serif',opacity:sending?0.7:1 }}>
          {sending?`⏳ ${t('admin.loading')}`:'📧 Envoyer le rapport maintenant'}
        </button>
      </Card>
    </div>
  );
}

// ══ COMPOSANT PRINCIPAL ══
export default function AdminDashboard() {
  const navigate = useNavigate();
  const { user } = useSelector(s=>s.auth);
  const { t } = useTranslation();
  const [stats,setStats]           = useState(null);
  const [pending,setPending]       = useState(0);
  const [agentOverride,setOverride]= useState(false);

  const params = new URLSearchParams(window.location.search);
  const view   = params.get('view') || 'overview';
  const goBack = () => navigate('/admin');

  useEffect(()=>{
    const load = async()=>{
      try {
        const [uR,lR] = await Promise.all([
          api.get('/admin/users?limit=1').catch(()=>null),
          api.get('/licenses?limit=1').catch(()=>null),
        ]);
        setStats({ users:uR?.data?.data?.total||0, licenses:lR?.data?.data?.total||0 });
        if(user?.role==='SUPER_ADMIN'){
          const dR = await api.get('/autonomy/decisions/pending').catch(()=>null);
          if(dR) setPending(dR.data?.data?.decisions?.length||0);
        }
      } catch(_){}
    };
    load();
  },[]);

  const props = { navigate, stats, pending, agentOverride, onToggleOverride:setOverride, user, onBack:goBack, t };

  return (
    <div style={{ background:'#020818',minHeight:'100vh',fontFamily:"'Segoe UI',sans-serif",color:'white' }}>
      {/* Header */}
      <div style={{ background:'linear-gradient(135deg,#041230,#0a0f1e)',borderBottom:'1px solid #1e3a5f',padding:'0 32px' }}>
        <div style={{ maxWidth:1200,margin:'0 auto',height:60,display:'flex',alignItems:'center',justifyContent:'space-between' }}>
          <div style={{ display:'flex',alignItems:'center',gap:10 }}>
            {view!=='overview' && (
              <button onClick={goBack} style={{ background:'transparent',border:'none',color:'#64748b',cursor:'pointer',fontSize:22,padding:'0 6px 0 0',lineHeight:1 }}>←</button>
            )}
            <span style={{ color:'#d4a017',fontWeight:800,fontSize:16 }}>🏛 DLA Registry</span>
            <span style={{ color:'#334155' }}>·</span>
            <span style={{ color:'#64748b',fontSize:13 }}>{t('admin.title')}</span>
            {view!=='overview' && (
              <><span style={{ color:'#334155' }}>·</span>
              <span style={{ color:'#94a3b8',fontSize:13,textTransform:'capitalize' }}>{view}</span></>
            )}
          </div>
          <div style={{ display:'flex',alignItems:'center',gap:10 }}>
            {agentOverride && <span style={{ background:'#ef444418',border:'1px solid #ef444444',color:'#fca5a5',fontSize:11,padding:'3px 10px',borderRadius:10,fontWeight:600 }}>{t('admin.override')}</span>}
            <button onClick={()=>navigate('/admin?view=profile')}
              style={{ background:'#1e293b',border:'1px solid #334155',borderRadius:8,color:'#94a3b8',padding:'6px 14px',cursor:'pointer',fontSize:12,fontFamily:'sans-serif' }}>
              👤 {user?.firstName}
            </button>
          </div>
        </div>
      </div>

      {/* Contenu */}
      <div style={{ maxWidth:1200,margin:'0 auto',padding:'28px 32px' }}>
        {view==='overview' && <OverviewView {...props}/>}
        {view==='profile'  && <ProfileView  {...props}/>}
        {view==='promote'  && <PromoteView  {...props}/>}
        {view==='override' && <OverrideView {...props}/>}
        {view==='users'    && <UsersView    {...props}/>}
        {view==='report'   && <ReportView   {...props}/>}
      </div>
    </div>
  );
}
