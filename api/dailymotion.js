/**
 * Dailymotion integration (Vercel Serverless Function).
 *
 * action=search&q=...     — страница dailymotion.com/search/{q}/,
 *                            извлекаются видео (JSON embedded)
 * action=browse&page=...  — лента: поиск по вращению популярных запросов
 * action=stream&id=...    — страница dailymotion.com/video/{id},
 *                            прямой mp4-URL (dmcdn.net)
 */

import {
  fail,
  findAll,
  json,
  parseDaysAgo,
  parseDuration,
  parseViews,
  pickQuery,
  unescapeJsonString,
  USER_AGENT,
} from './_shared.js';

async function dmSearch(query) {
  const resp = await fetch(`https://www.dailymotion.com/search/${encodeURIComponent(query)}/videos`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`Dailymotion search: HTTP ${resp.status}`);
  const html = await resp.text();

  // Видео-объекты во встроенном JSON (best-effort)
  const preloaded = safeJson(html);
  const rawVideos = [
    ...findAll(preloaded, 'video'),
    ...findAll(preloaded, 'x21775'),
    ...(Array.isArray(preloaded?.props?.page?.videos) ? preloaded.props.page.videos : []),
  ];
  const videos = [];
  const seen = new Set();

  for (const raw of rawVideos) {
    try {
      const id = raw.id || raw.uid || raw.videoId;
      if (!id || seen.has(id)) continue;
      const title = raw.title?.value || raw.title || raw.name || '';
      const author =
        raw.owner?.screenname || raw.owner?.name || raw.channel?.name || raw.author?.name || 'Dailymotion';
      if (!title) continue;

      seen.add(id);
      videos.push({
        id: `dailymotion_${id}`,
        provider: 'dailymotion',
        title: String(title),
        author: String(author),
        category: null,
        duration: parseDuration(
          raw.duration
            ? String(Math.floor(raw.duration / 60)) + ':' + String(raw.duration % 60).padStart(2, '0')
            : '',
        ),
        views: parseViews(raw.nb_views != null ? String(raw.nb_views) : raw.view_count),
        daysAgo: parseDaysAgo(
          raw.created_time ? new Date(raw.created_time * 1000).toISOString().slice(0, 10) : '',
        ),
        thumbnail: raw.thumbnail_url || raw.thumbnail_image_url || null,
        playback: null,
      });
    } catch {
      /* пропускаем */
    }
  }

  // Дополнительный извлекатель: ID + заголовки из HTML
  if (videos.length === 0) {
    const idRe = /"(?:id|uid)"\s*:\s*"?(\d{6,})"?/g;
    const titleRe = /"(?:title|name)"\s*:\s*"((?:[^"\\]|\\.){4,})"/g;
    let im;
    const titles = [];
    let tm;
    while ((tm = titleRe.exec(html)) !== null) titles.push(tm[1]);
    while ((im = idRe.exec(html)) !== null) {
      const id = im[1];
      if (seen.has(id)) continue;
      seen.add(id);
      videos.push({
        id: `dailymotion_${id}`,
        provider: 'dailymotion',
        title: unescapeJsonString(titles.shift() || `Dailymotion ${id}`),
        author: 'Dailymotion',
        category: null,
        duration: 0,
        views: 0,
        daysAgo: 30,
        thumbnail: null,
        playback: null,
      });
    }
  }

  if (videos.length === 0) {
    throw new Error('Dailymotion: search page parsed, no video entries found');
  }
  return videos;
}

/** Осторожно: ищет JSON-объект в странице (best-effort). */
function safeJson(html) {
  const m = html.match(/window\.__PRELOADED_STATE__\s*=\s*(\{.+?\})\s*;\s*<\/script>/s);
  if (m) {
    try {
      return JSON.parse(m[1]);
    } catch {
      return {};
    }
  }
  return {};
}

async function dmStream(id) {
  const resp = await fetch(`https://www.dailymotion.com/video/${encodeURIComponent(id)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`Dailymotion watch page: HTTP ${resp.status}`);
  const html = await resp.text();

  const title =
    html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/\s*—\s*Dailymotion\s*$/i, '') || 'Dailymotion video';

  // dmcdn.net mp4-URL в embedded JSON
  const patterns = [
    /"streamUrl"\s*:\s*"(https?:\/\/[^"]+)"/i,
    /"(https?:\/\/(?:www\.)?dmcdn\.net\/[^"]+\.mp4[^"]*)"/i,
    /"(https?:\/\/[^"]+\.mp4[^"]*)"/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) {
      const url = m[1].replace(/\\u002F/g, '/').replace(/\\\//g, '/');
      return { url, type: 'mp4', title, author: '', duration: 0 };
    }
  }

  throw new Error('Dailymotion: no playable stream found on page');
}

export default async function handler(request, response) {
  const { action, q, id, page, category } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await dmSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'browse') {
      const videos = await dmSearch(pickQuery(Number(page) || 0, category || 'other'));
      return json(response, { videos });
    }
    if (action === 'stream' && id) {
      const stream = await dmStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|browse|stream) or parameters');
  } catch (err) {
    return fail(response, `dailymotion: ${err.message || 'internal error'}`, 502);
  }
}
