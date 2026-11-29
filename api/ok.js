/**
 * OK.ru (Одноклассники) integration (Vercel Serverless Function).
 *
 * action=search&q=...     — страница ok.ru/search/video?q=...,
 *                            извлекаются видео (JSON embedded в страницу)
 * action=browse&page=...  — лента: поиск по вращению популярных запросов
 * action=stream&id=...    — страница ok.ru/video/{id}, прямой mp4/m3u8
 */

import {
  fail,
  extractAll,
  json,
  pickQuery,
  unescapeJsonString,
  USER_AGENT,
} from './_shared.js';

async function okSearch(query) {
  const resp = await fetch(`https://ok.ru/search/video?q=${encodeURIComponent(query)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`OK search page: HTTP ${resp.status}`);
  const html = await resp.text();

  const blocks = [
    ...extractAll(html, 'videos'),
    ...extractAll(html, 'result'),
    ...extractAll(html, 'items'),
  ];

  const videos = [];
  const seen = new Set();

  for (const block of blocks) {
    const idMatches = [
      ...block.matchAll(/"video_id"\s*:\s*"?(\d{6,})"?/g),
      ...block.matchAll(/\/video\/(\d{6,})/g),
    ];
    for (const idMatch of idMatches) {
      const videoId = idMatch[1];
      if (seen.has(videoId)) continue;

      const titleMatch = block.match(/"(?:title|name)"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      if (!titleMatch) continue;
      const title = unescapeJsonString(titleMatch[1]);
      if (!title) continue;

      const authorMatch = block.match(/"(?:author|owner_name|user_name)"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      const author = authorMatch ? unescapeJsonString(authorMatch[1]) : 'OK';

      const durationMatch = block.match(/"(?:duration|length)"\s*:\s*(\d+)/);
      const viewsMatch = block.match(/"(?:views|views_count)"\s*:\s*(\d+)/);

      seen.add(videoId);
      videos.push({
        id: `ok_${videoId}`,
        provider: 'ok',
        title,
        author,
        category: null,
        duration: Number(durationMatch?.[1]) || 0,
        views: Number(viewsMatch?.[1]) || 0,
        daysAgo: 30,
        thumbnail: null,
        playback: null,
      });
    }
  }

  if (videos.length === 0) {
    throw new Error('OK: search page parsed, no video entries found');
  }
  return videos;
}

async function okStream(id) {
  const resp = await fetch(`https://ok.ru/video/${encodeURIComponent(id)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`OK watch page: HTTP ${resp.status}`);
  const html = await resp.text();

  const title =
    html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/\s*—\s*OK\s*$/i, '') || 'OK video';

  const patterns = [
    /"(?:mp4|url)"\s*:\s*"(https?:\/\/[^"]+\.(?:mp4|m3u8)[^"]*)"/i,
    /"(https?:\/\/[^"]+\.(?:mp4|m3u8)[^"]*)"/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) {
      const url = m[1];
      return { url, type: url.endsWith('.m3u8') ? 'hls' : 'mp4', title, author: '', duration: 0 };
    }
  }

  throw new Error('OK: no playable stream found on page');
}

export default async function handler(request, response) {
  const { action, q, id, page, category } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await okSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'browse') {
      const videos = await okSearch(pickQuery(Number(page) || 0, category || 'other'));
      return json(response, { videos });
    }
    if (action === 'stream' && id) {
      const stream = await okStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|browse|stream) or parameters');
  } catch (err) {
    return fail(response, `ok: ${err.message || 'internal error'}`, 502);
  }
}
