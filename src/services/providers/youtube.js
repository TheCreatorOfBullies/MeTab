import { guessCategory } from '../categories.js';
import { callProviderApi, mockSearch, USE_MOCK } from './mock.js';

/**
 * YouTube — полнофункциональный провайдер.
 * Поиск → /api/youtube?action=search, лента → action=browse
 * (trending + вращение запросов), поток → action=stream.
 */
export const youtubeProvider = {
  id: 'youtube',
  name: 'YouTube',
  badge: 'YT',
  accent: '#ff0000',
  enabled: true,

  async search(query) {
    if (USE_MOCK) return mockSearch('youtube', query);
    const data = await callProviderApi(`/api/youtube?action=search&q=${encodeURIComponent(query)}`);
    return (data.videos || []).map((v) => ({
      ...v,
      category: v.category || guessCategory(v.title),
    }));
  },

  async browse(page, category) {
    if (USE_MOCK) return mockSearch('youtube', '');
    const data = await callProviderApi(
      `/api/youtube?action=browse&page=${page}&category=${encodeURIComponent(category || 'other')}`,
    );
    return (data.videos || []).map((v) => ({
      ...v,
      category: v.category || guessCategory(v.title),
    }));
  },

  async resolvePlayback(video) {
    if (USE_MOCK) return video.playback;
    const id = video.id.replace(/^youtube_/, '');
    const data = await callProviderApi(`/api/youtube?action=stream&id=${encodeURIComponent(id)}`);
    // googlevideo-URL прогоняем через прокси, чтобы обойти CORS
    return { type: data.type === 'hls' ? 'hls' : 'proxy', url: data.url };
  },
};
