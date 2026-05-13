// src/components/LanguageSelector.jsx
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../i18n';

export default function LanguageSelector({ compact = false }) {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);

  const current = LANGUAGES.find(l => l.code === i18n.language)
    || LANGUAGES.find(l => l.code === i18n.language?.split('-')[0])
    || LANGUAGES[0];

  const changeLanguage = (code) => {
    const lang = LANGUAGES.find(l => l.code === code);
    i18n.changeLanguage(code);
    // Set RTL for Arabic
    document.documentElement.dir = lang?.dir || 'ltr';
    document.documentElement.lang = code;
    setOpen(false);
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          background: open ? '#1e3a5f' : '#1e293b',
          border: '1px solid #334155', borderRadius: '8px',
          padding: compact ? '5px 10px' : '7px 14px',
          color: 'white', cursor: 'pointer', fontSize: '13px',
          transition: 'all 0.15s',
        }}
      >
        <span style={{ fontSize: '16px' }}>{current.flag}</span>
        {!compact && <span>{current.name}</span>}
        <span style={{ color: '#64748b', fontSize: '10px' }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <>
          {/* Backdrop */}
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 99 }}
            onClick={() => setOpen(false)}
          />
          {/* Dropdown */}
          <div style={{
            position: 'absolute', top: 'calc(100% + 6px)', right: 0,
            background: '#1e293b', border: '1px solid #334155',
            borderRadius: '10px', zIndex: 100, minWidth: '200px',
            boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
            overflow: 'hidden', maxHeight: '400px', overflowY: 'auto',
          }}>
            <div style={{ padding: '8px', borderBottom: '1px solid #334155' }}>
              <p style={{ color: '#64748b', fontSize: '11px', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em', padding: '4px 8px' }}>
                🌍 {t('settings.language')}
              </p>
            </div>
            {LANGUAGES.map(lang => (
              <button
                key={lang.code}
                onClick={() => changeLanguage(lang.code)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 14px', background: lang.code === current.code ? '#1e3a5f' : 'transparent',
                  border: 'none', color: lang.code === current.code ? '#60a5fa' : '#94a3b8',
                  cursor: 'pointer', fontSize: '13px', textAlign: 'left',
                  transition: 'background 0.1s',
                }}
                onMouseEnter={e => { if (lang.code !== current.code) e.currentTarget.style.background = '#0f172a'; }}
                onMouseLeave={e => { if (lang.code !== current.code) e.currentTarget.style.background = 'transparent'; }}
              >
                <span style={{ fontSize: '18px' }}>{lang.flag}</span>
                <span>{lang.name}</span>
                {lang.code === current.code && <span style={{ marginLeft: 'auto', color: '#60a5fa' }}>✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
