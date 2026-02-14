import React from 'react';
import i18n from 'i18next';

const languages = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'mr', label: 'मराठी' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'zh', label: '中文' },
  { code: 'fr', label: 'Français' }
];

export default function LanguageSwitcher({ compact }) {
  const [lng, setLng] = React.useState(i18n.language || 'en');
  React.useEffect(() => {
    const onChange = (l) => setLng(l);
    i18n.on('languageChanged', onChange);
    return () => { i18n.off('languageChanged', onChange); };
  }, []);

  const change = (e) => {
    const next = e.target.value;
    i18n.changeLanguage(next);
    try { localStorage.setItem('i18nextLng', next); } catch {}
  };

  return (
    <div className="flex items-center gap-2">
      <select value={lng} onChange={change} className={`border rounded-lg px-2 py-1 text-sm ${compact ? 'w-28' : 'w-full'}`} aria-label="Language">
        {languages.map(l => (
          <option key={l.code} value={l.code}>{l.label}</option>
        ))}
      </select>
    </div>
  );
}


