import { guessCategory } from '../categories.js';
import { callProviderApi, mockSearch, USE_MOCK } from './mock.js';

/** Dailymotion — полнофункциональный провайдер. */
export const dailymotionProvider = {
  id: 'dailymotion',
  name: 'Dailymotion',
  badge: 'DM',
  accent: '#002bff',
  enabled: true,

  async search(query) {
    if (USE_MOCK) return mockSearch('dailymotion', query);
    const data = await callProviderApi(`/api/dailymotion?action=search&q=${encodeURIComponent(query)}`);
    return (data.videos || []).map((v) => ({ ...v, category: v.category || guessCategory(v.title) }));
  },

  async browse(page, category) {
    if (USE_MOCK) return mockSearch('dailymotion', '');
    const data = await callProviderApi(
      `/api/dailymotion?action=browse&page=${page}&category=${encodeURIComponent(category || 'other')}`,
    );
    return (data.videos || []).map((v) => ({ ...v, category: v.category || guessCategory(v.title) }));
  },

  async resolvePlayback(video) {
    if (USE_MOCK) return video.playback;
    const id = video.id.replace(/^dailymotion_/, '');
    const data = await callProviderApi(`/api/dailymotion?action=stream&id=${encodeURIComponent(id)}`);
    return { type: data.type === 'hls' ? 'hls' : 'proxy', url: data.url };
  },
};
