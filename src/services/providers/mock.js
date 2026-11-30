import { videos } from '../../data/mockCatalog.js';

/**
 * В локальном dev-режиме (Vite) провайдеры отдают демо-каталог, чтобы
 * проверять UI без сети. В production (import.meta.env.DEV === false)
 * идут реальные запросы к api/* Vercel-функциям — без заглушек.
 */
export const USE_MOCK = import.meta.env.DEV;

/** Совместимость запросов: частичные совпадения по словам, рус/лат. */
export function matchScore(video, query) {
  const q = query.trim().toLowerCase();
  if (!q) return 0;

  const title = video.title.toLowerCase();
  const author = video.author.toLowerCase();

  if (title.includes(q)) return 10 + (title.startsWith(q) ? 5 : 0);
  if (author.includes(q)) return 6;

  // Многословный запрос: все слова должны встретиться в названии или авторстве
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((tok) => title.includes(tok) || author.includes(tok))) {
    return 8;
  }
  return 0;
}

/** Демо-поиск для провайдера: фильтрация каталога по коэффициенту. */
export function mockSearch(providerId, query) {
  return videos
    .filter((v) => v.provider === providerId)
    .map((v) => ({ ...v, score: matchScore(v, query) }))
    .filter((v) => v.score > 0)
    .sort((a, b) => b.score - a.score || b.views - a.views)
    .map(({ score, ...video }) => video);
}

/** Демо-лента для провайдера: весь каталог этого хостинга (по популярности). */
export function mockBrowse(providerId) {
  return videos
    .filter((v) => v.provider === providerId)
    .sort((a, b) => b.views - a.views || (a.daysAgo || 30) - (b.daysAgo || 30));
}

/** Адаптер ответа прокси в Video-контракт. */
export function normalizeVideo(raw, providerId) {
  return {
    id: raw.id || `${providerId}_${Date.now()}`,
    provider: providerId,
    title: raw.title || 'Без названия',
    author: raw.author || providerId,
    category: raw.category || null,
    duration: Number(raw.duration) || 0,
    views: Number(raw.views) || 0,
    daysAgo: Number(raw.daysAgo) || 30,
    thumbnail: raw.thumbnail || null,
    playback: raw.playback || null,
  };
}

/**
 * Загружает JSON от Vercel-функции провайдера.
 * На ошибке throw'ит с читаемым сообщением.
 */
export async function callProviderApi(path) {
  const resp = await fetch(path);
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || `${path}: HTTP ${resp.status}`);
  }
  return data;
}
