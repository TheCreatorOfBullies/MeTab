import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translate } from '../i18n/index.js';
import { getFile } from '../services/media/idb.js';

const STORAGE_KEY = 'metatube.state.v1';

const defaultSettings = {
  lang: 'ru',
  rememberSearchHistory: true,
  formFeed: true,
  persistSearchResults: true,
  autoWatchLater: true,
  nickname: '',
  avatarFileId: null,
  avatarColor: '#ff2d55',
};

const MAX_HISTORY = 100;
const MAX_SEARCH_HISTORY = 50;
const MAX_SEARCH_LIBRARY = 20; // количество сохранённых запросов
const MAX_SEARCH_LIBRARY_VIDEOS = 300; // лимит роликов в памяти запросов
const MAX_WATCH_LATER = 200;

/** Чиста загрузка состояния из localStorage с защитой от сломанных данных. */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { settings: defaultSettings, watchHistory: [], searchHistory: [], watchLater: [], searchLibrary: [] };
    const parsed = JSON.parse(raw);
    return {
      settings: { ...defaultSettings, ...(parsed.settings || {}) },
      watchHistory: Array.isArray(parsed.watchHistory) ? parsed.watchHistory : [],
      searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : [],
      watchLater: Array.isArray(parsed.watchLater) ? parsed.watchLater : [],
      searchLibrary: Array.isArray(parsed.searchLibrary) ? parsed.searchLibrary : [],
    };
  } catch {
    return { settings: defaultSettings, watchHistory: [], searchHistory: [], watchLater: [], searchLibrary: [] };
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

  const { settings, watchHistory, searchHistory, watchLater, searchLibrary } = state;

  /** Переводчик, привязанный к текущему языку настроек. */
  const t = useCallback((key, vars) => translate(settings.lang, key, vars), [settings.lang]);

  /** Мягкая смена одной настройки. */
  const updateSettings = useCallback((patch) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  /** Смена полей профиля (ник, аватар). */
  const updateProfile = useCallback((patch) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  /** Запись просмотра. progress — сколько процентов ролика просмотрено. */
  const addWatchHistory = useCallback(
    (video, progress = 0) => {
      setState((s) => {
        const entry = { video, watchedAt: Date.now(), progress };
        const without = s.watchHistory.filter((h) => h.video.id !== video.id);
        const nextHistory = [entry, ...without].slice(0, MAX_HISTORY);

        // авто-добавление в «Смотреть позже» по настройке
        let nextWatchLater = s.watchLater;
        if (s.settings.autoWatchLater) {
          if (!s.watchLater.some((h) => h.video.id === video.id)) {
            nextWatchLater = [{ video, addedAt: Date.now() }, ...s.watchLater].slice(0, MAX_WATCH_LATER);
          }
        }

        return { ...s, watchHistory: nextHistory, watchLater: nextWatchLater };
      });
    },
    [],
  );

  const removeWatchHistory = useCallback((videoId) => {
    setState((s) => ({
      ...s,
      watchHistory: s.watchHistory.filter((h) => h.video.id !== videoId),
    }));
  }, []);

  const clearWatchHistory = useCallback(() => {
    setState((s) => ({ ...s, watchHistory: [] }));
  }, []);

  // ——— «Смотреть позже» ———
  const addWatchLater = useCallback((video) => {
    setState((s) => {
      if (s.watchLater.some((h) => h.video.id === video.id)) return s;
      return { ...s, watchLater: [{ video, addedAt: Date.now() }, ...s.watchLater].slice(0, MAX_WATCH_LATER) };
    });
  }, []);

  const removeWatchLater = useCallback((videoId) => {
    setState((s) => ({
      ...s,
      watchLater: s.watchLater.filter((h) => h.video.id !== videoId),
    }));
  }, []);

  const clearWatchLater = useCallback(() => {
    setState((s) => ({ ...s, watchLater: [] }));
  }, []);

  const isInWatchLater = useCallback(
    (videoId) => watchLater.some((h) => h.video.id === videoId),
    [watchLater],
  );

  // ——— Память запросов: результаты каждого поиска сохраняются в ленту ———
  const saveSearchResults = useCallback((query, foundVideos) => {
    setState((s) => {
      if (!s.settings.persistSearchResults || !query || !foundVideos?.length) return s;

      const q = query.trim();
      const savedVideos = foundVideos.map((v) => ({ ...v, savedAt: Date.now() }));
      const existingIds = new Set(s.searchLibrary.flatMap((entry) => entry.videos.map((v) => v.id)));
      const fresh = savedVideos.filter((v) => !existingIds.has(v.id));

      const remaining = [...s.searchLibrary];
      while (remaining.length >= MAX_SEARCH_LIBRARY) remaining.pop();

      remaining.unshift({ query: q, at: Date.now(), videos: fresh });

      // общий лимит роликов в памяти
      let total = remaining.reduce((acc, e) => acc + e.videos.length, 0);
      const trimmed = remaining;
      while (total > MAX_SEARCH_LIBRARY_VIDEOS && trimmed.length > 1) {
        const dropped = trimmed.pop();
        total -= dropped.videos.length;
      }

      return { ...s, searchLibrary: trimmed };
    });
  }, []);

  const clearSearchLibrary = useCallback(() => {
    setState((s) => ({ ...s, searchLibrary: [] }));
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
      updateProfile,
      watchHistory,
      addWatchHistory,
      removeWatchHistory,
      clearWatchHistory,
      watchLater,
      addWatchLater,
      removeWatchLater,
      clearWatchLater,
      isInWatchLater,
      searchLibrary,
      saveSearchResults,
      clearSearchLibrary,
      searchHistory,
      addSearchHistory,
      clearSearchHistory,
      isWatched,
    }),
    [
      settings,
      t,
      updateSettings,
      updateProfile,
      watchHistory,
      addWatchHistory,
      removeWatchHistory,
      clearWatchHistory,
      watchLater,
      addWatchLater,
      removeWatchLater,
      clearWatchLater,
      isInWatchLater,
      searchLibrary,
      saveSearchResults,
      clearSearchLibrary,
      searchHistory,
      addSearchHistory,
      clearSearchHistory,
      isWatched,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

/**
 * Загружает аватар-URL: если загружен файл (blob в IndexedDB),
 * формирует object-URL, иначе — локальный SVG-подстановку
 * с буквой ника на цвете.
 */
export function useAvatarUrl() {
  const { settings } = useAppContext();
  const [url, setUrl] = useState(null);

  useEffect(() => {
    let revoked = false;
    let created = null;

    if (!settings.avatarFileId) {
      setUrl(null);
      return;
    }

    getFile(settings.avatarFileId)
      .then((blob) => {
        if (revoked || !blob) return;
        created = URL.createObjectURL(blob);
        setUrl(created);
      })
      .catch(() => {});

    return () => {
      revoked = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [settings.avatarFileId]);

  return url;
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext должен использоваться внутри <AppProvider>');
  return ctx;
}
