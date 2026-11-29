/**
 * OK.ru (Одноклассники) integration (Vercel Serverless Function).
 *
 * action=search&q=...   — страница ok.ru/search/video?q=..., из которой
 *                         извлекаются видео (JSON embedded в страницу)
 * action=stream&id=...  — страница ok.ru/video/{id}, из которой
 *                         извлекаются прямой mp4/m3u8-URL
 *
 * Лучше-effort-извлечение: OK меняет встроенную структуру, поэтому
 * парсинг идёт по ключевым JSON-полям. При сбое — явная ошибка.
 */

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

function json(res, data, status = 200) {
  res.status(status).json(data);
}

function fail(res, message, status = 400) {
  res.status(status).json({ error: message });
}

function unescapeJsonString(s) {
  return s.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

function extractAll(text, key) {
  const results = [];
  const re = new RegExp(`"${key}"\\s*:\\s*(\\[)`, 'g');
  let match;
  while ((match = re.exec(text)) !== null) {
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
      const type = url.endsWith('.m3u8') ? 'hls' : 'mp4';
      return { url, type, title, author: '', duration: 0 };
    }
  }

  throw new Error('OK: no playable stream found on page');
}

export default async function handler(request, response) {
  const { action, q, id } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await okSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'stream' && id) {
      const stream = await okStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|stream) or parameters');
  } catch (err) {
    return fail(response, `ok: ${err.message || 'internal error'}`, 502);
  }
}
