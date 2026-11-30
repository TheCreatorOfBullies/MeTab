/**
 * Wikimedia Commons integration (Vercel Serverless Function).
 *
 * open видео-хостинг (CC-клипсы, записи) с публичным MediaWiki API.
 *
 * action=search&q=...     — query API, поиск по namespace 6 (файлы)
 * action=stream&id=...    — например, «File:Big_Buck_Bunny.ogv» —
 *                            трансформируем в прямой URL к файлу
 */

import { fail, json, pickQuery, USER_AGENT } from './_shared.js';

async function wmSearch(query) {
  const api =
    `https://commons.wikimedia.org/w/api.php?action=query` +
    `&generator=search&gsrsearch=${encodeURIComponent(query)}` +
    `&gsrnamespace=6&gsrlimit=20` +
    `&prop=imageinfo&iiprop=url|mime|size&format=json`;

  const resp = await fetch(api, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
  if (!resp.ok) throw new Error(`Commons API: HTTP ${resp.status}`);
  const data = await resp.json();

  const pages = data?.query?.pages || {};
  const videos = [];
  for (const page of Object.values(pages)) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    if (!info.mime || !info.mime.startsWith('video/')) continue;

    videos.push({
      id: `commons_${page.title}`,
      provider: 'commons',
      title: page.title.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, ''),
      author: 'Wikimedia Commons',
      category: 'other',
      duration: 0,
      views: 0,
      daysAgo: 365,
      thumbnail: info.thumburl || info.url || null,
      // Прямой URL к файлу — плеер играет без отдельного stream-шага
      playback: { type: 'proxy', url: info.url },
    });
  }
  if (videos.length === 0) throw new Error('Commons: no video files found');
  return videos;
}

export default async function handler(request, response) {
  const { action, q, page, category } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await wmSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'browse') {
      const videos = await wmSearch(pickQuery(Number(page) || 0, category || 'other'));
      return json(response, { videos });
    }
    return fail(response, 'missing action (search|browse) or parameters');
  } catch (err) {
    return fail(response, `commons: ${err.message || 'internal error'}`, 502);
  }
}
