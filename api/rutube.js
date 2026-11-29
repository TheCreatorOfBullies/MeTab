/**
 * RuTube integration (Vercel Serverless Function).
 *
 * action=search&q=...   — поиск по api/rutube.ru (публичный ключ web-клиента)
 * action=stream&id=...  — страница rutube.ru/video/{id}/, из которой
 *                          извлекается прямой mp4-URL (JSON embedded в страницу)
 *
 * RuTube часто меняет структуру страницы — извлекатель удовлетворительно
 * устойчив, но если видео не находит, функция возвращает явную ошибку,
 * чтобы UI показывал «хостинг недоступен», а не пустую заглушку.
 */

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

function json(res, data, status = 200) {
  res.status(status).json(data);
}

function fail(res, message, status = 400) {
  res.status(status).json({ error: message });
}

/** «10:24» → секунды. */
function parseDuration(text) {
  if (!text) return 0;
  const parts = String(text).split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** «2 дня назад» → дни (упрощённо). */
function parseDaysAgo(text) {
  const m = String(text || '').match(/(\d+)/);
  return m ? Number(m[1]) : 30;
}

async function rutubeSearch(query) {
  // Ищем видео на RuTube через публичный ключ web-клиента
  const resp = await fetch(
    `https://api.rutube.ru/api/app/search/video/?app_id=rutube&query=${encodeURIComponent(query)}`,
    { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } },
  );
  if (!resp.ok) throw new Error(`RuTube search: HTTP ${resp.status}`);
  const data = await resp.json();

  const records = data?.data?.docs || data?.docs || [];
  const videos = [];
  for (const rec of records) {
    try {
      const id = rec.video_id || rec.id;
      const title = rec.title || '';
      const author = rec.channel?.name || rec.author || 'RuTube';
      if (!id || !title) continue;
      videos.push({
        id: `rutube_${id}`,
        provider: 'rutube',
        title,
        author,
        category: null,
        duration: Number(rec.duration) || 0,
        views: Number(rec.views) || 0,
        daysAgo: parseDaysAgo(rec.created_at ? `${Math.floor((Date.now() - new Date(rec.created_at).getTime()) / 86400000)} days ago` : ''),
        thumbnail: rec.preview_image_url || rec.thumbnail_url || null,
        playback: null,
      });
    } catch {
      /* пропускаем */
    }
  }
  return videos;
}

async function rutubeStream(id) {
  const resp = await fetch(`https://rutube.ru/video/${encodeURIComponent(id)}/`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`RuTube watch page: HTTP ${resp.status}`);
  const html = await resp.text();

  // Прямой mp4-URL лежит в встроенном JSON страницы
  const mp4 =
    html.match(/"(https?:\/\/[^"]+\.mp4[^"]*)"/i)?.[1] ||
    html.match(/"(https?:\/\/[^"]*rutube[^"]*\.mp4[^"]*)"/i)?.[1];
  if (mp4) {
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/ — RuTube.*$/, '') || '';
    return { url: mp4, type: 'mp4', title: title || 'RuTube video', author: '', duration: 0 };
  }

  // Или HLS
  const m3u8 = html.match(/"(https?:\/\/[^"]+\.m3u8[^"]*)"/i)?.[1];
  if (m3u8) {
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/ — RuTube.*$/, '') || '';
    return { url: m3u8, type: 'hls', title: title || 'RuTube video', author: '', duration: 0 };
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
