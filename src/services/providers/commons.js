import { callProviderApi, mockSearch, USE_MOCK } from './mock.js';

/**
 * Wikimedia Commons — открытый хостинг CC-видео (клипы, записи).
 * Прямой URL к файлу уже есть в ответе поиска — плеер играет сразу.
 */
export const commonsProvider = {
  id: 'commons',
  name: 'Wikimedia Commons',
  badge: 'WM',
  accent: '#8ba13a',
  enabled: true,

  async search(query) {
    if (USE_MOCK) return mockSearch('commons', query);
    const data = await callProviderApi(`/api/commons?action=search&q=${encodeURIComponent(query)}`);
    return data.videos || [];
  },

  async browse(page, category) {
    if (USE_MOCK) return mockSearch('commons', '');
    const data = await callProviderApi(
      `/api/commons?action=browse&page=${page}&category=${encodeURIComponent(category || 'other')}`,
    );
    return data.videos || [];
  },

  async resolvePlayback(video) {
    if (USE_MOCK) return video.playback;
    // Прямой URL уже в playback
    return video.playback || { type: 'proxy', url: video.url || '' };
  },
};
