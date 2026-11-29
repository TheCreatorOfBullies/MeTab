/**
 * RuTube integration (Vercel Serverless Function).
 *
 * action=search&q=...   — страница поиска rutube.ru/search/{q}/, из которой
 *                         извлекаются видео (JSON embedded в страницу)
 * action=stream&id=...  — страница rutube.ru/video/{id}/, из которой
 *                         извлекаются прямой mp4/m3u8-URL
 *
 * RuTube часто меняет структуру — извлекатель написан удовлетворительно
 * устойчиво (поиск по ключевым JSON-полям). При сбое функция возвращает
 * явную ошибку, чтобы UI показывал «хостинг недоступен», а не заглушку.
 */

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

function json(res, data, status = 200) {
  res.status(status).json(data);
}

function fail(res, message, status = 400) {
  res.status(status).json({ error: message });
}

/** Извлекает «строку без экранирования» из JSON-подобного текста. */
function unescapeJsonString(s) {
  return s.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

/**
 * Возвращает все found[key] в тексте, сохраняя порядок вхождения.
 * Используется для извлечения массива результатов из встроенного JSON.
 */
function extractAll(text, key) {
  const results = [];
  const re = new RegExp(`"${key}"\\s*:\\s*(\\[)`, 'g');
  let match;
  while ((match = re.exec(text)) !== null) {
    // balanced-brace scan от открывающей скобки
    let depth = 0;
    let end = -1;
    for (let i = match.index + 1; i < text.length; i++) {
      if (text[i] === '[') depth++;
      else if (text[i] === ']') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    if (end === -1) continue;
    results.push(text.slice(match.index + 1, end + 1));
  }
  return results;
}

/** «10:24» → секунды. */
function parseDuration(text) {
  if (!text) return 0;
  const parts = String(text).split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** «2 дня назад» / «1 month ago» → дни (упрощённо). */
function parseDaysAgo(text) {
  const m = String(text || '').match(/(\d+)/);
  if (!m) return 30;
  const n = Number(m[1]);
  if (/(month|месяц)/i.test(text)) return n * 30;
  if (/(week|нед)/i.test(text)) return n * 7;
  return n;
}

/** «1,2 млн просмотров» → число. */
function parseViews(text) {
  const m = String(text || '').replace(/[^\d.,]/g, '').match(/([\d.,]+)/);
  if (!m) return 0;
  const num = Number(m[1].replace(/[.,]/g, '.'));
  if (/млр|b\b/i.test(text)) return Math.round(num * 1e9);
  if (/мл|m\b/i.test(text)) return Math.round(num * 1e6);
  if (/тс|k\b/i.test(text)) return Math.round(num * 1e3);
  return Math.round(num);
}

async function rutubeSearch(query) {
  const resp = await fetch(`https://rutube.ru/search/${encodeURIComponent(query)}/`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`RuTube search page: HTTP ${resp.status}`);
  const html = await resp.text();

  // Массивы с видео на странице поиска
  const blocks = [
    ...extractAll(html, 'videos'),
    ...extractAll(html, 'results'),
    ...extractAll(html, 'items'),
  ];

  const videos = [];
  const seen = new Set();

  for (const block of blocks) {
    // каждая запись: video_id / title / channel name / duration / views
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
      const viewsMatch = block.match(/"views"\s*:\s*(\d+)/) || block.match(/"views"\s*:\s*"([\d.,\s]+)"/);
      const daysMatch = block.match(/"(?:date_added|created_at)"\s*:\s*"((?:[^"\\]|\\.)*)"/);

      seen.add(videoId);
      videos.push({
        id: `rutube_${videoId}`,
        provider: 'rutube',
        title,
        author,
        category: null,
        duration: Number(durationMatch?.[1]) || 0,
        views: Number((viewsMatch?.[1] || '').replace(/[^\d]/g, '')) || 0,
        daysAgo: daysMatch ? Math.max(0, Math.floor((Date.now() - new Date(daysMatch[1]).getTime()) / 86400000)) : 30,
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

  // RuTubeembedded JSON: videoUrl / cdnUrl / m3u8
  const patterns = [
    /"(?:videoUrl|cdnUrl)"\s*:\s*"(https?:\/\/[^"]+)"/i,
    /"(https?:\/\/[^"]+\.(?:mp4|m3u8)[^"]*)"/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) {
      const url = m[1];
      const type = url.endsWith('.m3u8') ? 'hls' : 'mp4';
      return { url, type, title, author: '', duration: 0 };
    }
  }

  throw new Error('RuTube: no playable stream found on page');
}

export default async function handler(request, response) {
  const { action, q, id } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await rutubeSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'stream' && id) {
      const stream = await rutubeStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|stream) or parameters');
  } catch (err) {
    return fail(response, `rutube: ${err.message || 'internal error'}`, 502);
  }
}
