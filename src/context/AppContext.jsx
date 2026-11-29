import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translate } from '../i18n/index.js';

const STORAGE_KEY = 'metatube.state.v1';

const defaultSettings = {
  lang: 'ru',
  rememberSearchHistory: true,
  formFeed: true,
};

const MAX_HISTORY = 100;
const MAX_SEARCH_HISTORY = 50;

/** Чиста загрузка состояния из localStorage с защитой от сломанных данных. */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { settings: defaultSettings, watchHistory: [], searchHistory: [] };
    const parsed = JSON.parse(raw);
    return {
      settings: { ...defaultSettings, ...(parsed.settings || {}) },
      watchHistory: Array.isArray(parsed.watchHistory) ? parsed.watchHistory : [],
      searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : [],
    };
  } catch {
    return { settings: defaultSettings, watchHistory: [], searchHistory: [] };
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [state, setState] = useState(loadState);

  // Автосохранение всего состояния в localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* сброс хранилища (квота превышена) — игнорируем */
    }
  }, [state]);

  const { settings, watchHistory, searchHistory } = state;

  /** Переводчик, привязанный к текущему языку настроек. */
  const t = useCallback((key, vars) => translate(settings.lang, key, vars), [settings.lang]);

  /** Мягкая смена одной настройки. */
  const updateSettings = useCallback((patch) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  /** Запись просмотра. progress — сколько процентов ролика просмотрено. */
  const addWatchHistory = useCallback((video, progress = 0) => {
    setState((s) => {
      const entry = { video, watchedAt: Date.now(), progress };
      const without = s.watchHistory.filter((h) => h.video.id !== video.id);
      const next = [entry, ...without];
      return { ...s, watchHistory: next.slice(0, MAX_HISTORY) };
    });
  }, []);

  const removeWatchHistory = useCallback((videoId) => {
    setState((s) => ({
      ...s,
      watchHistory: s.watchHistory.filter((h) => h.video.id !== videoId),
    }));
  }, []);

  const clearWatchHistory = useCallback(() => {
    setState((s) => ({ ...s, watchHistory: [] }));
  }, []);

  const addSearchHistory = useCallback((query) => {
    const q = (query || '').trim();
    if (!q) return;
    setState((s) => {
      if (!s.settings.rememberSearchHistory) return s;
      const next = s.searchHistory.filter((item) => item.toLowerCase() !== q.toLowerCase());
      return { ...s, searchHistory: [q, ...next].slice(0, MAX_SEARCH_HISTORY) };
    });
  }, []);

  const clearSearchHistory = useCallback(() => {
    setState((s) => ({ ...s, searchHistory: [] }));
  }, []);

  const isWatched = useCallback(
    (videoId) => watchHistory.some((h) => h.video.id === videoId),
    [watchHistory],
  );

  const value = useMemo(
    () => ({
      settings,
      t,
      updateSettings,
      watchHistory,
      addWatchHistory,
      removeWatchHistory,
      clearWatchHistory,
      searchHistory,
      addSearchHistory,
      clearSearchHistory,
      isWatched,
    }),
    [
      settings,
      t,
      updateSettings,
      watchHistory,
      addWatchHistory,
      removeWatchHistory,
      clearWatchHistory,
      searchHistory,
      addSearchHistory,
      clearSearchHistory,
      isWatched,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext должен использоваться внутри <AppProvider>');
  return ctx;
}
