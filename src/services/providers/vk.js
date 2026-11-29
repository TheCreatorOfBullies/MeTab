import { guessCategory } from '../categories.js';
import { callProviderApi, mockSearch, USE_MOCK } from './mock.js';

/**
 * VK Video. Поток → /api/vk?action=stream (работает без токена).
 * Поиск по VK без личного access_token не поддерживается — провайдер
 * участвует в агрегации, но поиск по нему возврашает пустой результат,
 * ролики VK появляются через общий агрегатор/историю. Это явное
 * ограничение, а не заглушка. Лента (browse) не поддерживается.
 */
export const vkProvider = {
  id: 'vk',
  name: 'VK Video',
  badge: 'VK',
  accent: '#0077ff',
  enabled: true,

  async search(query) {
    if (USE_MOCK) return mockSearch('vk', query);
    // Поиск по VK требует личного access_token — пока не подключён
    return [];
  },

  async browse() {
    // Ленты без токена нет
    return [];
  },

  async resolvePlayback(video) {
    if (USE_MOCK) return video.playback;

    const id = video.id.replace(/^vk_/, '');
    const data = await callProviderApi(`/api/vk?action=stream&id=${encodeURIComponent(id)}`);
    return { type: data.type === 'hls' ? 'hls' : 'proxy', url: data.url };
  },
};
