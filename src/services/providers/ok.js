import { guessCategory } from '../categories.js';
import { callProviderApi, mockSearch, USE_MOCK } from './mock.js';

/**
 * OK.ru (Одноклассники) — полнофункциональный провайдер:
 * поиск → /api/ok?action=search, лента → action=browse,
 * поток → action=stream.
 */
export const okProvider = {
  id: 'ok',
  name: 'OK Video',
  badge: 'OK',
  accent: '#ff6a00',
  enabled: true,

  async search(query) {
    if (USE_MOCK) return mockSearch('ok', query);

    const data = await callProviderApi(`/api/ok?action=search&q=${encodeURIComponent(query)}`);
    return (data.videos || []).map((v) => ({
      ...v,
      category: v.category || guessCategory(v.title),
    }));
  },

  async browse(page, category) {
    if (USE_MOCK) return mockSearch('ok', '');

    const data = await callProviderApi(
      `/api/ok?action=browse&page=${page}&category=${encodeURIComponent(category || 'other')}`,
    );
    return (data.videos || []).map((v) => ({
      ...v,
      category: v.category || guessCategory(v.title),
    }));
  },

  async resolvePlayback(video) {
    if (USE_MOCK) return video.playback;

    const id = video.id.replace(/^ok_/, '');
    const data = await callProviderApi(`/api/ok?action=stream&id=${encodeURIComponent(id)}`);
    return { type: data.type === 'hls' ? 'hls' : 'proxy', url: data.url };
  },
};
