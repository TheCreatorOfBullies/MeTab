import { guessCategory } from '../categories.js';
import { callProviderApi, mockSearch, USE_MOCK } from './mock.js';

/**
 * RuTube — полнофункциональный провайдер:
 * поиск → /api/rutube?action=search, поток → /api/rutube?action=stream.
 */
export const rutubeProvider = {
  id: 'rutube',
  name: 'RuTube',
  badge: 'RT',
  accent: '#0068ff',
  enabled: true,

  async search(query) {
    if (USE_MOCK) return mockSearch('rutube', query);

    const data = await callProviderApi(`/api/rutube?action=search&q=${encodeURIComponent(query)}`);
    return (data.videos || []).map((v) => ({
      ...v,
      category: v.category || guessCategory(v.title),
    }));
  },

  async resolvePlayback(video) {
    if (USE_MOCK) return video.playback;

    const id = video.id.replace(/^rutube_/, '');
    const data = await callProviderApi(`/api/rutube?action=stream&id=${encodeURIComponent(id)}`);
    return { type: data.type === 'hls' ? 'hls' : 'proxy', url: data.url };
  },
};
