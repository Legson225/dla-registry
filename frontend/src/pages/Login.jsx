import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { loginUser } from '../store/slices/authSlice';
import LanguageSelector from '../components/LanguageSelector';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector(s => s.auth);
  const { t } = useTranslation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const result = await dispatch(loginUser(form));
    if (loginUser.fulfilled.match(result)) {
      navigate('/dashboard');
    } else {
      setError(result.payload || t('common.error'));
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a' }}>
      <div style={{ background: '#1e293b', padding: '40px', borderRadius: '12px', width: '100%', maxWidth: '400px', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' }}>

        {/* Sélecteur de langue */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
          <LanguageSelector compact />
        </div>

        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <img src="/favicon-64x64.png" alt="DLA" style={{ width: '48px', height: '48px', borderRadius: '8px', marginBottom: '12px' }} onError={e => e.target.style.display = 'none'} />
          <h1 style={{ color: '#6366f1', fontSize: '28px', fontWeight: 'bold', margin: 0 }}>{t('app.name')}</h1>
          <p style={{ color: '#94a3b8', marginTop: '8px' }}>{t('auth.loginTitle')}</p>
        </div>

        {error && (
          <div style={{ background: '#dc2626', color: 'white', padding: '12px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ color: '#cbd5e1', fontSize: '14px', display: 'block', marginBottom: '6px' }}>{t('auth.email')}</label>
            <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required
              placeholder="votre@email.com"
              style={{ width: '100%', padding: '10px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box' }} />
          </div>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#cbd5e1', fontSize: '14px', display: 'block', marginBottom: '6px' }}>{t('auth.password')}</label>
            <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required
              placeholder="••••••••"
              style={{ width: '100%', padding: '10px 12px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: 'white', fontSize: '14px', boxSizing: 'border-box' }} />
          </div>
          <button type="submit" disabled={loading}
            style={{ width: '100%', padding: '12px', background: loading ? '#4338ca' : '#6366f1', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer' }}>
            {loading ? t('common.loading') : t('auth.loginBtn')}
          </button>
        </form>

        <p style={{ color: '#64748b', textAlign: 'center', marginTop: '24px', fontSize: '14px' }}>
          {t('auth.noAccount')}{' '}
          <Link to="/register" style={{ color: '#6366f1', textDecoration: 'none' }}>{t('auth.register')}</Link>
        </p>
      </div>
    </div>
  );
}
