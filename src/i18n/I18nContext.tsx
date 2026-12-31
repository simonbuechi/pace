import React, { createContext, useContext, useMemo } from 'react';
import { useSettings } from '../context/SettingsContext';
import { TRANSLATIONS, type Locale, type TranslationKey } from './translations';

interface I18nContextValue {
  locale: Locale;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function detectSystemLocale(): Locale {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('de')) {
    return 'de';
  }
  return 'en';
}

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useSettings();

  const locale: Locale = useMemo(() => {
    const pref = settings.language || 'system';
    if (pref === 'en' || pref === 'de') return pref;
    return detectSystemLocale();
  }, [settings.language]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      t: (key: TranslationKey) => TRANSLATIONS[locale][key] ?? TRANSLATIONS.en[key],
    }),
    [locale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: 'en',
      t: (key: TranslationKey) => TRANSLATIONS.en[key],
    };
  }
  return ctx;
}
