import { callProviderApi, mockSearch, USE_MOCK } from './mock.js';

/**
 * Generic-адаптеры для кино-хостингов. Каждый сайт — отдельный
 * провайдер, но разбор единый: /api/generic?action=...&site=...
 * Список пресетов лежит в api/generic.js (SITES).
 */
function makeGenericProvider({ id, name, badge, accent }) {
  return {
    id,
    name,
    badge,
    accent,
    enabled: true,

    async search(query) {
      if (USE_MOCK) return mockSearch(id, query);
      const data = await callProviderApi(`/api/generic?action=search&site=${id}&q=${encodeURIComponent(query)}`);
      return data.videos || [];
    },

    async browse(page, category) {
      if (USE_MOCK) return mockSearch(id, '');
      const data = await callProviderApi(
        `/api/generic?action=browse&site=${id}&page=${page}&category=${encodeURIComponent(category || 'movies')}`,
      );
      return data.videos || [];
    },

    async resolvePlayback(video) {
      if (USE_MOCK) return video.playback;
      const data = await callProviderApi(
        `/api/generic?action=stream&site=${id}&url=${encodeURIComponent(video.pageUrl || '')}`,
      );
      return { type: data.type === 'hls' ? 'hls' : 'proxy', url: data.url };
    },
  };
}

export const vidozaProvider = makeGenericProvider({
  id: 'vidoza',
  name: 'Vidoza',
  badge: 'VD',
  accent: '#e67e22',
});

export const vidfracProvider = makeGenericProvider({
  id: 'vidfrac',
  name: 'Vidfrac',
  badge: 'VF',
  accent: '#16a085',
});

export const videoklubProvider = makeGenericProvider({
  id: 'videoklub',
  name: 'VideoKlub',
  badge: 'VK',
  accent: '#8e44ad',
});
