import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const LANGUAGES = [
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'pt', name: 'Português', flag: '🇧🇷' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
  { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
  { code: 'ko', name: '한국어', flag: '🇰🇷' },
  { code: 'sw', name: 'Kiswahili', flag: '🇰🇪' },
  { code: 'id', name: 'Indonesia', flag: '🇮🇩' },
];

export default function LanguageSelector() {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find(l => l.code === i18n.language?.split('-')[0]) || LANGUAGES[0];

  const changeLanguage = (code) => {
    i18n.changeLanguage(code);
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    setOpen(false);
  };

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <button onClick={() => setOpen(!open)} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '8px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', padding: '7px 12px', color: 'white', cursor: 'pointer', fontSize: '13px' }}>
        <span style={{ fontSize: '16px' }}>{current.flag}</span>
        <span style={{ flex: 1, textAlign: 'left' }}>{current.name}</span>
        <span style={{ color: '#64748b', fontSize: '10px' }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 99 }} onClick={() => setOpen(false)} />
          <div style={{ position: 'absolute', bottom: 'calc(100% + 6px)', left: 0, right: 0, background: '#1e293b', border: '1px solid #334155', borderRadius: '10px', zIndex: 100, maxHeight: '300px', overflowY: 'auto', boxShadow: '0 -20px 60px rgba(0,0,0,0.5)' }}>
            {LANGUAGES.map(lang => (
              <button key={lang.code} onClick={() => changeLanguage(lang.code)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '9px 14px', background: lang.code === current.code ? '#1e3a5f' : 'transparent', border: 'none', color: lang.code === current.code ? '#60a5fa' : '#94a3b8', cursor: 'pointer', fontSize: '13px', textAlign: 'left' }}>
                <span style={{ fontSize: '16px' }}>{lang.flag}</span>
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