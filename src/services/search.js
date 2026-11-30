/**
 * Агрегатор поиска.
 *
 * Запрос пользователя посылается во ВСЕ включённые провайдеры хостингов,
 * результаты объединяются, удаляются дубли и сортируются по релевантности.
 *
 * Ошибки провайдеров не прерывают поиск: нерабочий хостинг просто
 * не даёт результатов. Если ВСЕ включённые провайдеры упали и результатов
 * нуль, бросаем ошибку — UI покажет явное «не удалось получить результаты».
 */
import { providers } from './providers/index.js';

const MAX_RESULTS = 60;

/** Нормализация для дедупликации: «То же название у того же автора» = дубль. */
function dedupKey(video) {
  return `${video.title.toLowerCase().trim()}::${video.author.toLowerCase().trim()}`;
}

export async function aggregateSearch(query, options = {}) {
  const q = (query || '').trim();
  if (!q) return [];

  const active = providers.filter((p) => p.enabled);
  const results = [];
  const errors = [];

  await Promise.all(
    active.map(async (provider) => {
      try {
        const found = await provider.search(q);
        for (const video of found || []) results.push(video);
      } catch (err) {
        errors.push(`${provider.name}: ${err.message || 'error'}`);
      }
    }),
  );

  const seen = new Map();
  for (const video of results) {
    const key = dedupKey(video);
    const existing = seen.get(key);
    if (!existing) seen.set(key, video);
  }

  const merged = [...seen.values()];

  if (merged.length === 0 && errors.length === active.length) {
    throw new Error(`Все провайдеры недоступны: ${errors.join('; ')}`);
  }

  // Сортируем по популярности и дате выхода: сначала по просмотрам,
  // затем по новизне
  return merged
    .sort(
      (a, b) =>
        b.views - a.views || (a.daysAgo || 30) - (b.daysAgo || 30),
    )
    .slice(0, MAX_RESULTS);
}

/**
 * Разрешает воспроизведение для ролика провайдера.
 * Используется на странице просмотра: подхватывает прямой поток
 * из хостинга и отдаёт его нашему плееру.
 */
export async function resolvePlayback(video) {
  const provider = providers.find((p) => p.id === video.provider);
  if (!provider) {
    if (video.playback) return video.playback;
    throw new Error('Провайдер не найден');
  }
  return provider.resolvePlayback(video);
}

/**
 * Лента (browse): бесконечная прокрутка. Запрос посылается во все
 * включённые провайдеры, у которых есть browse; результаты объединяются,
 * дедуплицируются и сортируются по популярности и дате выхода.
 * Падающий провайдер просто не даёт видео — лента продолжает работать.
 */
export async function aggregateBrowse({ page = 0, category = 'other' } = {}) {
  const active = providers.filter((p) => p.enabled && typeof p.browse === 'function');
  const results = [];

  await Promise.all(
    active.map(async (provider) => {
      try {
        const found = await provider.browse(page, category) || [];
        for (const video of found) results.push(video);
      } catch {
        /* хостинг временно недоступен — пропускаем */
      }
    }),
  );

  const seen = new Map();
  for (const video of results) {
    if (!seen.has(video.id)) seen.set(video.id, video);
  }

  return [...seen.values()].sort(
    (a, b) => b.views - a.views || (a.daysAgo || 30) - (b.daysAgo || 30),
  );
}
