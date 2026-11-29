/**
 * Агрегатор поиска.
 *
 * Запрос пользователя посылается во ВСЕ провайдеры хостингов, результаты
 * объединяются, удаляются дубли и сортируются по релевантности.
 *
 * Сейчас поиск работает синхронно над демо-каталогом. Когда провайдеры
 * переведены на реальные эндпоинты, достаточно оставить функцию async —
 * она уже зарезервирован под это, UI вызывает её через await.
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

  const seen = new Map();

  for (const provider of providers) {
    const results = provider.search(q);
    for (const video of results) {
      const key = dedupKey(video);
      const existing = seen.get(key);
      // При дубликате оставляем запись с бо́льшим коэффициентом релевантности
      if (!existing || (video.score ?? 0) > (existing.score ?? 0)) {
        seen.set(key, video);
      }
    }
  }

  return [...seen.values()]
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || b.views - a.views)
    .slice(0, MAX_RESULTS);
}
