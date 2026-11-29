import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { deleteFile, getFile, putFile } from '../services/media/idb.js';

const STORAGE_KEY = 'metatube.media.v1';

/**
 * Медиатека: треки, альбомы, импортированные пользователем mp3/mp4.
 *
 * Метаданные треков и альбомов — в localStorage, блобы импортированных
 * файлов — в IndexedDB. Треки из хостингов ссылаются на playback
 * (поток, который плеер разрешает через прокси).
 */

const MediaContext = createContext(null);

function loadMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { tracks: [], albums: [] };
    const parsed = JSON.parse(raw);
    return {
      tracks: Array.isArray(parsed.tracks) ? parsed.tracks : [],
      albums: Array.isArray(parsed.albums) ? parsed.albums : [],
    };
  } catch {
    return { tracks: [], albums: [] };
  }
}

/** Пробует получить длительность файла через скрытый медиаэлемент. */
function probeDuration(url, isVideo) {
  return new Promise((resolve) => {
    const el = isVideo ? document.createElement('video') : document.createElement('audio');
    el.preload = 'metadata';
    el.onloadedmetadata = () => resolve(el.duration || 0);
    el.onerror = () => resolve(0);
    el.src = url;
    el.load();
  });
}

function extName(filename) {
  const dot = filename.lastIndexOf('.');
  return dot >= 0 ? filename.slice(0, dot) : filename;
}

export function MediaProvider({ children }) {
  const [meta, setMeta] = useState(loadMeta);
  const blobUrlsRef = useRef(new Map()); // trackId → objectURL

  // Метаданные в localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
    } catch {
      /* сброс хранилища (квота) — игнорируем */
    }
  }, [meta]);

  const { tracks, albums } = meta;

  // ——— Импорт файлов mp3/mp4 ———
  const importFiles = useCallback(async (fileList) => {
    const accepted = Array.from(fileList || []).filter((file) => {
      const okType =
        (file.type && (file.type.startsWith('audio/') || file.type.startsWith('video/'))) ||
        /\.(mp3|mp4)$/i.test(file.name);
      return okType;
    });

    const created = [];
    for (const file of accepted) {
      const id = `file_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      try {
        await putFile(id, file);
        const url = URL.createObjectURL(file);
        const duration = await probeDuration(url, file.type.startsWith('video'));
        URL.revokeObjectURL(url);

        const track = {
          id,
          title: extName(file.name) || 'Без названия',
          artist: 'Импорт',
          albumId: null,
          source: 'import',
          fileId: id,
          duration,
          thumbnail: null,
          providerId: null,
          addedAt: Date.now(),
        };
        created.push(track);
      } catch {
        /* файл не поместился — пропускаем */
      }
    }

    if (created.length) {
      setMeta((m) => ({ ...m, tracks: [...created, ...m.tracks] }));
    }
    return { imported: created.length, rejected: (fileList?.length || 0) - created.length };
  }, []);

  // ——— Добавление трека из хостинга (музыка) ———
  const addTrackFromVideo = useCallback((video, playback) => {
    const id = `${video.provider}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const track = {
      id,
      title: video.title || 'Без названия',
      artist: video.author || 'Неизвестный исполнитель',
      albumId: null,
      source: 'hosting',
      playback: playback || video.playback || null,
      videoId: video.id || null,
      duration: video.duration || 0,
      thumbnail: video.thumbnail || null,
      providerId: video.provider,
      addedAt: Date.now(),
    };
    setMeta((m) => ({ ...m, tracks: [track, ...m.tracks] }));
    return track;
  }, []);

  const isInLibrary = useCallback(
    (title, artist) => tracks.some((tr) => tr.title === title && tr.artist === artist),
    [tracks],
  );

  // ——— Удаление ———
  const removeTrack = useCallback((trackId) => {
    const url = blobUrlsRef.current.get(trackId);
    if (url) {
      URL.revokeObjectURL(url);
      blobUrlsRef.current.delete(trackId);
    }
    setMeta((m) => ({
      ...m,
      tracks: m.tracks.filter((t) => t.id !== trackId),
    }));
    getFile(trackId).then((blob) => {
      if (blob) deleteFile(trackId);
    });
  }, []);

  // ——— Альбомы ———
  const createAlbum = useCallback((name) => {
    const id = `album_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const album = { id, name: name?.trim() || 'Без названия', createdAt: Date.now() };
    setMeta((m) => ({ ...m, albums: [album, ...m.albums] }));
    return album;
  }, []);

  const renameAlbum = useCallback((albumId, name) => {
    setMeta((m) => ({
      ...m,
      albums: m.albums.map((a) => (a.id === albumId ? { ...a, name } : a)),
    }));
  }, []);

  const deleteAlbum = useCallback((albumId) => {
    setMeta((m) => ({
      ...m,
      albums: m.albums.filter((a) => a.id !== albumId),
      tracks: m.tracks.map((t) => (t.albumId === albumId ? { ...t, albumId: null } : t)),
    }));
  }, []);

  const assignTrack = useCallback((trackId, albumId) => {
    setMeta((m) => ({
      ...m,
      tracks: m.tracks.map((t) => (t.id === trackId ? { ...t, albumId } : t)),
    }));
  }, []);

  // ——— Получить воспроизводимый URL для трека ———
  const getTrackUrl = useCallback(
    (track) => {
      if (track.source === 'import') {
        const cached = blobUrlsRef.current.get(track.id);
        if (cached) return cached;
        // загрузка блика и создание URL — асинхронно, но для плеера
        // вызываем через обещание через state-free подход:
        return getFile(track.id).then((blob) => {
          if (!blob) return null;
          const url = URL.createObjectURL(blob);
          blobUrlsRef.current.set(track.id, url);
          return url;
        });
      }
      if (track.playback?.url) return track.playback.url;
      return null;
    },
    [],
  );

  const albumMap = useMemo(() => {
    const map = new Map(albums.map((a) => [a.id, a]));
    return map;
  }, [albums]);

  const albumsWithCover = useMemo(
    () =>
      albums.map((album) => {
        const albumTracks = tracks.filter((t) => t.albumId === album.id);
        const cover = albumTracks[0]?.thumbnail || null;
        return { ...album, trackCount: albumTracks.length, cover };
      }),
    [albums, tracks],
  );

  const value = useMemo(
    () => ({
      tracks,
      albums,
      albumsWithCover,
      albumMap,
      importFiles,
      addTrackFromVideo,
      isInLibrary,
      removeTrack,
      createAlbum,
      renameAlbum,
      deleteAlbum,
      assignTrack,
      getTrackUrl,
    }),
    [
      tracks,
      albums,
      albumsWithCover,
      albumMap,
      importFiles,
      addTrackFromVideo,
      isInLibrary,
      removeTrack,
      createAlbum,
      renameAlbum,
      deleteAlbum,
      assignTrack,
      getTrackUrl,
    ],
  );

  return <MediaContext.Provider value={value}>{children}</MediaContext.Provider>;
}

export function useMedia() {
  const ctx = useContext(MediaContext);
  if (!ctx) throw new Error('useMedia должен использоваться внутри <MediaProvider>');
  return ctx;
}
