import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
} from '../shared/constants';
import type { SearchSettings, ThemePreference } from '../shared/types';

function loadStoredSettings(): SearchSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SearchSettings>;

    const domainScope =
      parsed.domainScope === 'tld' ||
      parsed.domainScope === 'sld' ||
      parsed.domainScope === 'both'
        ? parsed.domainScope
        : DEFAULT_SETTINGS.domainScope;

    const contentType =
      parsed.contentType === 'all' ||
      parsed.contentType === 'websites' ||
      parsed.contentType === 'profiles' ||
      parsed.contentType === 'onchain_profiles' ||
      parsed.contentType === 'offchain_profiles'
        ? parsed.contentType
        : DEFAULT_SETTINGS.contentType;

    const connectionType =
      parsed.connectionType === 'all' || parsed.connectionType === 'dnssec'
        ? parsed.connectionType
        : DEFAULT_SETTINGS.connectionType;

    const validLang = SUPPORTED_LANGUAGES.some(
      (l) => l.code.toUpperCase() === String(parsed.language ?? '').toUpperCase(),
    )
      ? String(parsed.language).toUpperCase()
      : DEFAULT_SETTINGS.language;

    const theme: ThemePreference =
      parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system'
        ? parsed.theme
        : DEFAULT_SETTINGS.theme;

    return {
      domainScope,
      contentType,
      connectionType,
      language: validLang,
      theme,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function getResolvedTheme(theme: ThemePreference): 'light' | 'dark' {
  if (theme === 'dark') return 'dark';
  if (theme === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function useSettings() {
  const [settings, setSettings] = useState<SearchSettings>(() => loadStoredSettings());
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    getResolvedTheme(loadStoredSettings().theme),
  );

  // Persist changes
  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Apply theme class & meta theme-color
  useEffect(() => {
    const apply = () => {
      const next = getResolvedTheme(settings.theme);
      setResolvedTheme(next);
      const root = document.documentElement;
      if (next === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', next === 'dark' ? '#101216' : '#FFFFFF');
      }
    };

    apply();

    if (settings.theme === 'system' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => apply();
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    return undefined;
  }, [settings.theme]);

  // Apply RTL/LTR direction based on selected search language
  useEffect(() => {
    const langObj = SUPPORTED_LANGUAGES.find((l) => l.code === settings.language);
    const dir = langObj?.dir ?? 'ltr';
    document.documentElement.setAttribute('dir', dir);
    document.documentElement.setAttribute('lang', (langObj?.code ?? 'EN').toLowerCase());
  }, [settings.language]);

  const updateSettings = useCallback((patch: Partial<SearchSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      domainScope: 'tld',
      contentType: 'all',
      connectionType: 'all',
      language: 'EN',
    }));
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const current = getResolvedTheme(prev.theme);
      return { ...prev, theme: current === 'dark' ? 'light' : 'dark' };
    });
  }, []);

  const currentLanguage =
    SUPPORTED_LANGUAGES.find((l) => l.code === settings.language) ?? SUPPORTED_LANGUAGES[0];

  const isRtl = currentLanguage.dir === 'rtl';

  return {
    settings,
    resolvedTheme,
    currentLanguage,
    isRtl,
    updateSettings,
    resetFilters,
    toggleTheme,
  };
}
