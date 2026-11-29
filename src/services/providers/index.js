/**
 * Реестр провайдеров хостингов.
 *
 * Контракт провайдера:
 *   {
 *     id, name, badge, accent, enabled,
 *     search(query): Promise<Video[]>,
 *     browse(page, category): Promise<Video[]>,  // лента для infinite scroll
 *     resolvePlayback(video): Promise<{ type: 'mp4'|'hls'|'proxy', url }>
 *   }
 *
 * Video: { id, provider, title, author, category, duration, views,
 *         daysAgo, thumbnail, playback, pageUrl? }
 *
 * Реальные запросы идут через серверные прокси (api/*.js), чтобы
 * обойти CORS-ограничения хостингов. UI и плеер работают с контрактом
 * и не знают, откуда видео пришло.
 */
import { youtubeProvider } from './youtube.js';
import { rutubeProvider } from './rutube.js';
import { vkProvider } from './vk.js';
import { okProvider } from './ok.js';
import { dailymotionProvider } from './dailymotion.js';
import { peertubeProvider } from './peertube.js';
import { archiveProvider } from './archive.js';
import { commonsProvider } from './commons.js';
import { vidozaProvider, vidfracProvider, videoklubProvider } from './generic.js';

export const providers = [
  youtubeProvider,
  rutubeProvider,
  vkProvider,
  okProvider,
  dailymotionProvider,
  peertubeProvider,
  archiveProvider,
  commonsProvider,
  vidozaProvider,
  vidfracProvider,
  videoklubProvider,
];

export function getProvider(id) {
  return providers.find((p) => p.id === id) || null;
}
