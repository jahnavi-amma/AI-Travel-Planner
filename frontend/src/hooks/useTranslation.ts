import { useState } from 'react';
import { en } from '../locales/en.js';
import { es } from '../locales/es.js';

type LocaleType = 'en' | 'es';
const translations = { en, es };

export function useTranslation() {
  const [locale, setLocale] = useState<LocaleType>(() => {
    return (localStorage.getItem('lang') as LocaleType) || 'en';
  });

  const changeLanguage = (lang: LocaleType) => {
    localStorage.setItem('lang', lang);
    setLocale(lang);
    window.location.reload(); // Reload to refresh language across the app
  };

  const t = (key: keyof typeof en): string => {
    return translations[locale][key] || translations['en'][key] || String(key);
  };

  return { t, locale, changeLanguage };
}
