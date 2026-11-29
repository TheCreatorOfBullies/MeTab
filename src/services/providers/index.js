/**
 * Реестр провайдеров хостингов.
 *
 * Каждый провайдер — это модуль с единообразным контрактом:
 *
 *   {
 *     id: string,
 *     name: string,          // отображаемое название
 *     badge: string,         // короткая нашивка (2-3 символа)
 *     accent: string,        // цвет для бейджа и акцентов
 *     search(query): Video[]  // возвращает найденные видео этого хостинга
 *   }
 *
 * Замена демо-реализации на реальную: внутри search() нужно добавлять запрос
 * к API/эндпоинту хостинга (или к нашему бэкенд-прокси) и преобразовать
 * ответ в объекты Video (такой же формат, как в data/mockCatalog.js).
 * UI и плеер при этом не меняются — они работают с контрактом.
 */
import { videos } from '../../data/mockCatalog.js';

/**
 * Совместимость запросов: поддержка русской и латинской либо,
 * частичных совпадений по словам.
 */
export function matchScore(video, query) {
  const q = query.trim().toLowerCase();
  if (!q) return 0;

  const title = video.title.toLowerCase();
  const author = video.author.toLowerCase();

  if (title.includes(q)) return 10 + (title.startsWith(q) ? 5 : 0);
  if (author.includes(q)) return 6;

  // Многословный запрос: все слова должны встретиться в названии или авторстве
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((tok) => title.includes(tok) || author.includes(tok))) {
    return 8;
  }
  return 0;
}

/** Демо-реализация поиска для провайдера: фильтрация каталога по коэффициенту. */
function searchCatalog(providerId, query) {
  return videos
    .filter((v) => v.provider === providerId)
    .map((v) => ({ ...v, score: matchScore(v, query) }))
    .filter((v) => v.score > 0)
    .sort((a, b) => b.score - a.score || b.views - a.views)
    .map(({ score, ...video }) => video);
}

export const youtubeProvider = {
  id: 'youtube',
  name: 'YouTube',
  badge: 'YT',
  accent: '#ff0000',
  search: (query) => searchCatalog('youtube', query),
};

export const rutubeProvider = {
  id: 'rutube',
  name: 'RuTube',
  badge: 'RT',
  accent: '#0068ff',
  search: (query) => searchCatalog('rutube', query),
};

export const vkProvider = {
  id: 'vk',
  name: 'VK Video',
  badge: 'VK',
  accent: '#0077ff',
  search: (query) => searchCatalog('vk', query),
};

export const okProvider = {
  id: 'ok',
  name: 'OK Video',
  badge: 'OK',
  accent: '#ff6a00',
  search: (query) => searchCatalog('ok', query),
};

export const patreonProvider = {
  id: 'patreon',
  name: 'Patreon',
  badge: 'PT',
  accent: '#ff424d',
  search: (query) => searchCatalog('patreon', query),
};

export const hostingProvider = {
  id: 'hosting',
  name: 'Хостинг фильмов и сериалов',
  badge: 'Х',
  accent: '#7c5cff',
  search: (query) => searchCatalog('hosting', query),
};

export const providers = [
  youtubeProvider,
  rutubeProvider,
  vkProvider,
  okProvider,
  patreonProvider,
  hostingProvider,
];

export function getProvider(id) {
  return providers.find((p) => p.id === id) || null;
}
