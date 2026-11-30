import { guessCategory } from '../categories.js';
import { callProviderApi, mockSearch, USE_MOCK } from './mock.js';

/**
 * PeerTube — децентрализованный видеохостинг с публичным API.
 * Из нескольких инстансов получаем как инди-фильмы, так и видео.
 */
export const peertubeProvider = {
  id: 'peertube',
  name: 'PeerTube',
  badge: 'PT',
  accent: '#ff6b6b',
  enabled: true,

  async search(query) {
    if (USE_MOCK) return mockSearch('peertube', query);
    const data = await callProviderApi(`/api/peertube?action=search&q=${encodeURIComponent(query)}`);
    return (data.videos || []).map((v) => ({ ...v, category: v.category || guessCategory(v.title) }));
  },

  async browse(page, category) {
    if (USE_MOCK) return mockSearch('peertube', '');
    const data = await callProviderApi(
      `/api/peertube?action=browse&page=${page}&category=${encodeURIComponent(category || 'other')}`,
    );
    return (data.videos || []).map((v) => ({ ...v, category: v.category || guessCategory(v.title) }));
  },

  async resolvePlayback(video) {
    if (USE_MOCK) return video.playback;
    const uuid = video.id.replace(/^peertube_/, '');
    const data = await callProviderApi(`/api/peertube?action=stream&id=${encodeURIComponent(uuid)}`);
    return { type: 'proxy', url: data.url };
  },
};
