/**
 * RuTube integration (Vercel Serverless Function).
 *
 * action=search&q=...     — страница поиска rutube.ru/search/{q}/,
 *                            извлекаются видео (JSON embedded в страницу)
 * action=browse&page=...  — лента: поиск по вращению популярных запросов
 * action=stream&id=...    — страница rutube.ru/video/{id}/, прямой mp4/m3u8
 *
 * Лучше-effort-извлечение: при сбое — явная ошибка, чтобы UI показывал
 * «хостинг недоступен», а не заглушку.
 */

import {
  fail,
  extractAll,
  json,
  pickQuery,
  unescapeJsonString,
  USER_AGENT,
} from './_shared.js';

async function rutubeSearch(query) {
  const resp = await fetch(`https://rutube.ru/search/${encodeURIComponent(query)}/`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`RuTube search page: HTTP ${resp.status}`);
  const html = await resp.text();

  const blocks = [
    ...extractAll(html, 'videos'),
    ...extractAll(html, 'results'),
    ...extractAll(html, 'items'),
  ];

  const videos = [];
  const seen = new Set();

  for (const block of blocks) {
    const idMatches = [...block.matchAll(/"video_id"\s*:\s*"?(\d{6,})"?/g)];
    for (const idMatch of idMatches) {
      const videoId = idMatch[1];
      if (seen.has(videoId)) continue;

      const titleMatch = block.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      if (!titleMatch) continue;
      const title = unescapeJsonString(titleMatch[1]);
      if (!title) continue;

      const channelMatch =
        block.match(/"channel_name"\s*:\s*"((?:[^"\\]|\\.)*)"/) ||
        block.match(/"channel"\s*:\s*\{[^}]*?"name"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      const author = channelMatch ? unescapeJsonString(channelMatch[1]) : 'RuTube';

      const durationMatch = block.match(/"duration"\s*:\s*(\d+)/);
      const viewsMatch = block.match(/"views"\s*:\s*(\d+)/);
      const daysMatch = block.match(/"(?:date_added|created_at)"\s*:\s*"((?:[^"\\]|\\.)*)"/);

      seen.add(videoId);
      videos.push({
        id: `rutube_${videoId}`,
        provider: 'rutube',
        title,
        author,
        category: null,
        duration: Number(durationMatch?.[1]) || 0,
        views: Number(viewsMatch?.[1]) || 0,
        daysAgo: daysMatch
          ? Math.max(0, Math.floor((Date.now() - new Date(daysMatch[1]).getTime()) / 86400000))
          : 30,
        thumbnail: null,
        playback: null,
      });
    }
  }

  if (videos.length === 0) {
    throw new Error('RuTube: search page parsed, no video entries found');
  }
  return videos;
}

async function rutubeStream(id) {
  const resp = await fetch(`https://rutube.ru/video/${encodeURIComponent(id)}/`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`RuTube watch page: HTTP ${resp.status}`);
  const html = await resp.text();

  const title =
    html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/ — RuTube.*$/, '') || 'RuTube video';

  // RuTubeembedded JSON: videoUrl / cdnUrl / m3u8, либо прямой mp4-URL
  const patterns = [
    /"(?:videoUrl|cdnUrl)"\s*:\s*"(https?:\/\/[^"]+)"/i,
    /"(https?:\/\/[^"]+\.(?:mp4|m3u8)[^"]*)"/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) {
      const url = m[1];
      return { url, type: url.endsWith('.m3u8') ? 'hls' : 'mp4', title, author: '', duration: 0 };
    }
  }

  throw new Error('RuTube: no playable stream found on page');
}

export default async function handler(request, response) {
  const { action, q, id, page, category } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await rutubeSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'browse') {
      const videos = await rutubeSearch(pickQuery(Number(page) || 0, category || 'other'));
      return json(response, { videos });
    }
    if (action === 'stream' && id) {
      const stream = await rutubeStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|browse|stream) or parameters');
  } catch (err) {
    return fail(response, `rutube: ${err.message || 'internal error'}`, 502);
  }
}
