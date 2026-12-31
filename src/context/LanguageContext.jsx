import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { LANGUAGES, TRANSLATIONS } from '../lib/i18n';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'pocket_promise_language';

/**
 * Provides UI localization (English, Hindi, Marathi) persisted in localStorage.
 */
export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'hi' || saved === 'mr') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'en';
  });

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  const t = useCallback(
    (key, params) => {
      const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
      let text = dict[key] ?? TRANSLATIONS.en[key] ?? key;
      if (params) {
        Object.entries(params).forEach(([k, v]) => {
          text = text.replaceAll(`{${k}}`, String(v));
        });
      }
      return text;
    },
    [language]
  );

  const currentLangMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        languages: LANGUAGES,
        emailTemplateIndex: currentLangMeta.emailTemplateIndex,
        speechLocale: currentLangMeta.speechLocale || 'en-IN',
        languageLabel: currentLangMeta.nativeLabel,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}

