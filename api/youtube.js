/**
 * YouTube integration (Vercel Serverless Function).
 *
 * Делает то, что прямо из браузера работает нестабильно или вовсе не
 * работает из-за CORS:
 *  - action=search&q=...   — поиск через внутренний API web-клиента
 *                            (youtubei/v1/search, публичный ключ web-клиента)
 *  - action=stream&id=...  — страница watch, из которой извлекается
 *                            ytInitialPlayerResponse и выбирается прямой
 *                            поток video/mp4 (или m3u8)
 *
 * Результат нормализуется в общий Video-контракт, который UI не видит.
 */

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

// Публичный ключ web-клиента YouTube (вложен в любую страницу youtube.com)
const WEB_API_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';
const WEB_CLIENT_VERSION = '2.20250101.00.00';

function json(res, data, status = 200) {
  res.status(status).json(data);
}

function fail(res, message, status = 400) {
  res.status(status).json({ error: message });
}

/** Рекурсивный поиск всех объектов с заданным ключом в JSON. */
function findAll(obj, key, found = []) {
  if (!obj || typeof obj !== 'object') return found;
  if (Array.isArray(obj)) {
    for (const item of obj) findAll(item, key, found);
    return found;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (k === key) found.push(v);
    if (v && typeof v === 'object') findAll(v, key, found);
  }
  return found;
}

/** «10:24» или «1:02:03» → секунды. */
function parseDuration(text) {
  if (!text) return 0;
  const parts = String(text).split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** «1,2 млн просмотров» / «842K views» → число. */
function parseViews(text) {
  if (!text) return 0;
  const match = String(text).replace(/[^\d.,]/g, '').match(/([\d.,]+)/);
  if (!match) return 0;
  const num = Number(match[1].replace(/[.,]/g, '.'));
  const lower = String(text).toLowerCase();
  if (lower.includes('млр') || lower.includes('b ') || lower.includes('billion')) return Math.round(num * 1_000_000_000);
  if (lower.includes('мл') || lower.includes('m ') || lower.includes('million')) return Math.round(num * 1_000_000);
  if (lower.includes('тс') || lower.includes('k ') || lower.includes('thousand')) return Math.round(num * 1_000);
  return Math.round(num);
}

/** «2 дня назад» / «2 weeks ago» → дни. */
function parseDaysAgo(text) {
  if (!text) return 30;
  const m = String(text).match(/(?:(\d+)\s*(?:день|дня|дней|day|days|week|weeks|week))/i);
  if (!m) return 30;
  const n = Number(m[1]);
  const unit = m[2].toLowerCase();
  if (unit.startsWith('week')) return n * 7;
  return n;
}

async function youtubeSearch(query) {
  const body = {
    context: {
      client: {
        clientName: 'WEB',
        clientVersion: WEB_CLIENT_VERSION,
        hl: 'ru',
        gl: 'RU',
      },
    },
    query,
  };

  const resp = await fetch(
    `https://www.youtube.com/youtubei/v1/search?key=${WEB_API_KEY}&prettyPrint=false`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': USER_AGENT,
        Origin: 'https://www.youtube.com',
      },
      body: JSON.stringify(body),
    },
  );

  if (!resp.ok) throw new Error(`YouTube search: HTTP ${resp.status}`);
  const data = await resp.json();

  const renderers = findAll(data, 'videoRenderer');
  const videos = [];
  for (const r of renderers) {
    try {
      const id = r.videoId;
      if (!id) continue;
      const title = r.title?.runs?.[0]?.text || r.title?.simpleText || '';
      const author =
        r.ownerText?.runs?.[0]?.text ||
        r.longBylineText?.runs?.[0]?.text ||
        r.ownerText?.simpleText ||
        '';
      if (!title || !author) continue;

      videos.push({
        id: `youtube_${id}`,
        provider: 'youtube',
        title,
        author,
        category: null, // тег ставится клиентской heuristic в providers/youtube.js
        duration: parseDuration(r.lengthText?.simpleText),
        views: parseViews(r.viewCountText?.simpleText),
        daysAgo: parseDaysAgo(r.publishedTimeText?.simpleText),
        thumbnail: r.thumbnail?.thumbnails?.slice(-1)[0]?.url || null,
        playback: null, // разрешается через action=stream
      });
    } catch {
      /* пропускаем сломанную запись */
    }
  }
  return videos;
}

async function youtubeStream(id) {
  const resp = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(id)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`YouTube watch page: HTTP ${resp.status}`);
  const html = await resp.text();

  // Ищем ytInitialPlayerResponse в странице
  const match = html.match(/ytInitialPlayerResponse\s*=\s*(\{.+?\})\s*;\s*(?:var\s+ytInitialData|<\/script>)/s);
  if (!match) throw new Error('YouTube player response not found');

  const player = JSON.parse(match[1]);
  const status = player.playabilityStatus?.status;
  if (status !== 'OK') {
    throw new Error(`YouTube playability: ${player.playabilityStatus?.reason || status}`);
  }

  const details = player.videoDetails || {};
  const formats = player.streamingData?.adaptiveFormats || [];

  // Предпочитаем mp4 до ~720p (сбалансированно по качеству и объёму)
  const mp4Formats = formats.filter((f) => f.mimeType?.includes('video/mp4') && f.url);
  let chosen = null;
  for (const f of mp4Formats) {
    const quality = Number(f.quality) || 0;
    if (quality <= 136) {
      chosen = f; // 136 = 720p, нужно наше сортировка вниз
    }
    if (quality === 136) break;
  }
  if (!chosen) chosen = mp4Formats[mp4Formats.length - 1] || null;

  // Если только HLS — берём m3u8
  if (!chosen) {
    const hls = formats.find((f) => f.url && f.url.includes('.m3u8'));
    if (hls) {
      return {
        url: hls.url,
        type: 'hls',
        title: details.title,
        author: details.author,
        duration: Number(details.lengthSeconds) || 0,
      };
    }
    throw new Error('YouTube: no playable format found');
  }

  return {
    url: chosen.url,
    type: 'mp4',
    title: details.title,
    author: details.author,
    duration: Number(details.lengthSeconds) || 0,
  };
}

export default async function handler(request, response) {
  const { action, q, id } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await youtubeSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'stream' && id) {
      const stream = await youtubeStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|stream) or parameters');
  } catch (err) {
    return fail(response, `youtube: ${err.message || 'internal error'}`, 502);
  }
}
