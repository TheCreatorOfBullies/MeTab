/**
 * YouTube integration (Vercel Serverless Function).
 *
 * action=search&q=...     — поиск через youtubei/v1/search
 * action=browse&page=...  — лента: 0 — trending (youtubei/v1/browse),
 *                           后续 страницы — поиск по вращению популярных
 *                           запросов (чтобы лента не заканчивалась)
 * action=stream&id=...    — watch-страница, прямой mp4/m3u8
 *
 * Результат нормализуется в общий Video-контракт.
 */

import {
  fail,
  findAll,
  json,
  parseDaysAgo,
  parseDuration,
  parseViews,
  pickQuery,
  USER_AGENT,
} from './_shared.js';

// Публичный ключ web-клиента YouTube (вложен в любую страницу youtube.com)
const WEB_API_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';
const WEB_CLIENT_VERSION = '2.20250101.00.00';

const CLIENT_CONTEXT = {
  context: {
    client: {
      clientName: 'WEB',
      clientVersion: WEB_CLIENT_VERSION,
      hl: 'ru',
      gl: 'RU',
    },
  },
};

async function youtubeApi(path, body) {
  const resp = await fetch(`https://www.youtube.com/youtubei/v1/${path}?key=${WEB_API_KEY}&prettyPrint=false`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': USER_AGENT,
      Origin: 'https://www.youtube.com',
    },
    body: JSON.stringify({ ...CLIENT_CONTEXT, ...body }),
  });
  if (!resp.ok) throw new Error(`YouTube ${path}: HTTP ${resp.status}`);
  return resp.json();
}

/** Параметры ответа → normalized video. */
function toVideo(r) {
  const id = r.videoId;
  if (!id) return null;
  const title = r.title?.runs?.[0]?.text || r.title?.simpleText || '';
  const author =
    r.ownerText?.runs?.[0]?.text ||
    r.longBylineText?.runs?.[0]?.text ||
    r.ownerText?.simpleText ||
    '';
  if (!title || !author) return null;
  return {
    id: `youtube_${id}`,
    provider: 'youtube',
    title,
    author,
    category: null,
    duration: parseDuration(r.lengthText?.simpleText),
    views: parseViews(r.viewCountText?.simpleText),
    daysAgo: parseDaysAgo(r.publishedTimeText?.simpleText),
    thumbnail: r.thumbnail?.thumbnails?.slice(-1)[0]?.url || null,
    playback: null,
  };
}

function collectVideos(data) {
  const renderers = findAll(data, 'videoRenderer');
  return renderers.map(toVideo).filter(Boolean);
}

async function youtubeSearch(query) {
  const data = await youtubeApi('search', { query });
  return collectVideos(data);
}

async function youtubeBrowse(page, category) {
  if (page === 0) {
    // Trending — реальная лента YouTube
    try {
      const data = await youtubeApi('browse', { browseId: 'FEtrending' });
      const videos = collectVideos(data);
      if (videos.length) return videos;
    } catch {
      /* падаем на вращение запросов ниже */
    }
  }
  // Далее — поворот популярных запросов (бесконечная лента)
  return youtubeSearch(pickQuery(page, category));
}

async function youtubeStream(id) {
  const resp = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`YouTube watch page: HTTP ${resp.status}`);
  const html = await resp.text();

  const match = html.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\})\s*;\s*(?:var\s+ytInitialData|<\/script>)/s);
  if (!match) throw new Error('YouTube player response not found');

  const player = JSON.parse(match[1]);
  if (player.playabilityStatus?.status !== 'OK') {
    throw new Error(`YouTube playability: ${player.playabilityStatus?.reason || 'blocked'}`);
  }

  const formats = player.streamingData?.adaptiveFormats || [];
  const mp4 = formats.filter((f) => f.mimeType?.includes('video/mp4') && f.url);
  let chosen = null;
  for (const f of mp4) {
    const quality = Number(f.quality) || 0;
    if (quality <= 136) chosen = f;
    if (quality === 136) break;
  }
  if (!chosen) chosen = mp4[mp4.length - 1] || null;

  if (chosen) {
    return {
      url: chosen.url,
      type: 'mp4',
      title: player.videoDetails?.title || '',
      author: player.videoDetails?.author || '',
      duration: Number(player.videoDetails?.lengthSeconds) || 0,
    };
  }

  const hls = formats.find((f) => f.url && f.url.includes('.m3u8'));
  if (hls) {
    return {
      url: hls.url,
      type: 'hls',
      title: player.videoDetails?.title || '',
      author: player.videoDetails?.author || '',
      duration: Number(player.videoDetails?.lengthSeconds) || 0,
    };
  }
  throw new Error('YouTube: no playable format found');
}

export default async function handler(request, response) {
  const { action, q, id, page, category } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await youtubeSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'browse') {
      const videos = await youtubeBrowse(Number(page) || 0, category || 'other');
      return json(response, { videos });
    }
    if (action === 'stream' && id) {
      const stream = await youtubeStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|browse|stream) or parameters');
  } catch (err) {
    return fail(response, `youtube: ${err.message || 'internal error'}`, 502);
  }
}
