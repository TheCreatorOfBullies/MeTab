/**
 * Общий поиск видео по всем источникам, которые у нас есть на клиенте:
 * история просмотров, «Смотреть позже», память запросов и (в dev) каталог.
 * Используется для перехода на страницу просмотра по id.
 */
import { findVideoById as findInCatalog } from '../data/mockCatalog.js';

export function findVideoAnywhere(id, { watchHistory = [], watchLater = [], searchLibrary = [] } = {}) {
  const sources = [...watchHistory, ...watchLater, ...searchLibrary.map((e) => e)];
  for (const source of sources) {
    const videos = Array.isArray(source) ? source : source.videos || [];
    const found = videos.find((v) => v.id === id);
    if (found) return found;
  }
  return findInCatalog(id);
}
