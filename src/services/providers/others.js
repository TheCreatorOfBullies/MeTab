import { USE_MOCK, mockSearch } from './mock.js';

/**
 * Дополнительные хостинги (OK, Patreon, открытые хостинги фильмов и
 * сериалов). Поток для них в production требует предустановленных
 * эндпоинтов/адаптера (каждый сайт — своя структура страницы), поэтому
 * в production эти провайдеры помечены enabled=false и не участвуют в
 * поиске, но остаются видны в UI с пометкой. В dev отдают демо-каталог.
 */

function makePassthroughProvider({ id, name, badge, accent }) {
  return {
    id,
    name,
    badge,
    accent,
    enabled: USE_MOCK,
    async search(query) {
      if (!USE_MOCK) return [];
      return mockSearch(id, query);
    },
    async resolvePlayback(video) {
      return video.playback;
    },
  };
}

export const okProvider = makePassthroughProvider({
  id: 'ok',
  name: 'OK Video',
  badge: 'OK',
  accent: '#ff6a00',
});

export const patreonProvider = makePassthroughProvider({
  id: 'patreon',
  name: 'Patreon',
  badge: 'PT',
  accent: '#ff424d',
});

export const hostingProvider = makePassthroughProvider({
  id: 'hosting',
  name: 'Хостинг фильмов и сериалов',
  badge: 'Х',
  accent: '#7c5cff',
});
