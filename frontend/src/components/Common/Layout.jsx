import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { logout } from '../../store/slices/authSlice';
import LanguageSelector from '../LanguageSelector';

export default function Layout({ children }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector(s => s.auth);
  const { t } = useTranslation();

  const navItems = [
    { path: '/dashboard',       label: t('nav.dashboard'), icon: '🏠' },
    { path: '/licenses',        label: t('nav.licenses'),  icon: '🔑' },
    { path: '/dashboard/apps',  label: 'Mes Applications', icon: '📦' },
    { path: '/validate',        label: 'Valider Licence',  icon: '🔐' },
    { path: '/pricing',         label: t('nav.pricing'),   icon: '💳' },
    { path: '/chat',            label: t('nav.chat'),      icon: '🤖' },
    { path: '/settings',        label: t('nav.settings'),  icon: '⚙️' },
  ];

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const TIER_COLORS = { FREE: '#64748b', PREMIUM: '#6366f1', ENTERPRISE: '#f59e0b' };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
      {/* Sidebar */}
      <div style={{ width: '240px', background: '#1e293b', borderRight: '1px solid #334155', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>

        {/* Logo */}
        <div style={{ padding: '20px 16px', borderBottom: '1px solid #334155' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '2px' }}>
            <img src="/favicon-32x32.png" alt="DLA" style={{ width: '24px', height: '24px', borderRadius: '4px' }} onError={e => e.target.style.display='none'} />
            <h2 style={{ color: '#6366f1', margin: 0, fontSize: '17px', fontWeight: 'bold' }}>
              {t('app.name')}
            </h2>
          </div>
          <p style={{ color: '#475569', margin: '2px 0 0 34px', fontSize: '10px', letterSpacing: '0.05em' }}>
            {t('app.version')}
          </p>
        </div>

        {/* Navigation */}
        <nav style={{ padding: '12px 8px', flex: 1 }}>
          {navItems.map(item => {
            const active = item.path === '/dashboard/apps'
              ? location.pathname.startsWith('/dashboard/apps')
              : location.pathname === item.path;
            return (
              <Link key={item.path} to={item.path} style={{ textDecoration: 'none' }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '10px 12px', borderRadius: '8px', marginBottom: '2px',
                  background: active ? '#6366f133' : 'transparent',
                  color: active ? '#818cf8' : '#94a3b8',
                  fontSize: '14px', fontWeight: active ? '600' : '400',
                  transition: 'all 0.15s',
                }}>
                  <span style={{ fontSize: '16px' }}>{item.icon}</span>
                  {item.label}
                </div>
              </Link>
            );
          })}

          {/* Admin link */}
          {['ADMIN', 'SUPER_ADMIN'].includes(user?.role) && (
            <>
              <div style={{ margin: '10px 0', borderTop: '1px solid #334155' }} />
              <Link to="/admin" style={{ textDecoration: 'none' }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '12px',
                  padding: '10px 12px', borderRadius: '8px',
                  color: location.pathname.startsWith('/admin') ? '#fbbf24' : '#f59e0b',
                  fontSize: '14px', fontWeight: '600',
                  background: location.pathname.startsWith('/admin') ? '#f59e0b22' : 'transparent',
                }}>
                  <span>👑</span> {t('nav.admin')}
                </div>
              </Link>
              {[
                { path: '/admin/autonomy', icon: '🤖', label: 'Agents IA' },
                { path: '/admin/licenses', icon: '🔑', label: 'Licences' },
                { path: '/admin/finances', icon: '💰', label: 'Finances' },
                { path: '/admin/support',  icon: '🎧', label: 'Support' },
                { path: '/admin/ads',      icon: '📣', label: 'Annonces' },
              ].map(item => (
                <Link key={item.path} to={item.path} style={{ textDecoration: 'none' }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '10px',
                    padding: '7px 12px 7px 28px', borderRadius: '8px', marginBottom: '2px',
                    background: location.pathname === item.path ? '#f59e0b15' : 'transparent',
                    color: location.pathname === item.path ? '#fbbf24' : '#94a3b8',
                    fontSize: '13px', transition: 'all 0.15s',
                  }}
                    onMouseEnter={e => e.currentTarget.style.color = '#fbbf24'}
                    onMouseLeave={e => e.currentTarget.style.color = location.pathname === item.path ? '#fbbf24' : '#94a3b8'}
                  >
                    <span>{item.icon}</span> {item.label}
                  </div>
                </Link>
              ))}
            </>
          )}
        </nav>

        {/* Bottom section */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid #334155' }}>

          {/* Language Selector */}
          <div style={{ marginBottom: '12px' }}>
            <LanguageSelector />
          </div>

          {/* User info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', padding: '8px', background: '#0f172a', borderRadius: '8px' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%',
              background: TIER_COLORS[user?.tier] || '#6366f1',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: 'white', fontSize: '13px', fontWeight: 'bold', flexShrink: 0,
            }}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <p style={{ color: 'white', margin: 0, fontSize: '13px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.firstName} {user?.lastName}
              </p>
              <p style={{ color: TIER_COLORS[user?.tier] || '#6366f1', margin: 0, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {t(`tiers.${user?.tier}`) || user?.tier}
              </p>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            style={{
              width: '100%', padding: '8px',
              background: '#dc262622', color: '#f87171',
              border: '1px solid #dc262644', borderRadius: '6px',
              cursor: 'pointer', fontSize: '13px', transition: 'all 0.15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#dc262633'}
            onMouseLeave={e => e.currentTarget.style.background = '#dc262622'}
          >
            🚪 {t('nav.logout')}
          </button>
        </div>
      </div>

      {/* Main content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {children}
      </div>
    </div>
  );
}
