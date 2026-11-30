import { guessCategory } from '../categories.js';
import { callProviderApi, mockSearch, USE_MOCK } from './mock.js';

/**
 * Internet Archive — открытый архив, включая фильмы и старые
 * видео. Публичный API без ключей.
 */
export const archiveProvider = {
  id: 'archive',
  name: 'Internet Archive',
  badge: 'IA',
  accent: '#4a90d9',
  enabled: true,

  async search(query) {
    if (USE_MOCK) return mockSearch('archive', query);
    const data = await callProviderApi(`/api/archive?action=search&q=${encodeURIComponent(query)}`);
    return (data.videos || []).map((v) => ({ ...v, category: v.category || guessCategory(v.title) }));
  },

  async browse(page, category) {
    if (USE_MOCK) return mockSearch('archive', '');
    const data = await callProviderApi(
      `/api/archive?action=browse&page=${page}&category=${encodeURIComponent(category || 'movies')}`,
    );
    return (data.videos || []).map((v) => ({ ...v, category: v.category || guessCategory(v.title) }));
  },

  async resolvePlayback(video) {
    if (USE_MOCK) return video.playback;
    const identifier = video.id.replace(/^archive_/, '');
    const data = await callProviderApi(`/api/archive?action=stream&id=${encodeURIComponent(identifier)}`);
    return { type: data.type === 'hls' ? 'hls' : 'proxy', url: data.url };
  },
};
