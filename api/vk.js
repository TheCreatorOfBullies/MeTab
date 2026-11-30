/**
 * VK integration (Vercel Serverless Function).
 *
 * action=stream&id=... — страница vk.com/videos/{id}, из которой
 *                         извлекаются mp4-URL встроенного видеоплеера.
 *
 * ВK сильно штампует защиту: если страница требует вход, функция
 * возвращает явную ошибку — UI покажет «хостинг недоступен»,
 * а не пустую заглушку. Поиск по VK без личного access_token
 * ограничен; по умолчанию VK participating в поиске через
 * /api/search-интеграцию, которую можно подключить позже.
 */

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

function json(res, data, status = 200) {
  res.status(status).json(data);
}

function fail(res, message, status = 400) {
  res.status(status).json({ error: message });
}

function parseDuration(text) {
  if (!text) return 0;
  const parts = String(text).split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

async function vkStream(id) {
  const resp = await fetch(`https://vk.com/videos/${encodeURIComponent(id)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`VK watch page: HTTP ${resp.status}`);
  const html = await resp.text();

  // VK плеер embedded содержит mp4-URL в JSON страницы — ищем любые
  // mp4-URL и явное поле mp4_url
  const mp4 =
    html.match(/"mp4_url"\s*:\s*"(https?:\/\/[^"]+)"/i)?.[1] ||
    html.match(/"(https?:\/\/[^"]*(?:vk|vkvideo|cs)[^"]*\.mp4[^"]*)"/i)?.[1] ||
    html.match(/"(https?:\/\/[^"]+\.mp4[^"]*)"/i)?.[1];
  if (mp4) {
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/\s*—\s*VK\s*$/i, '') || '';
    return { url: mp4, type: 'mp4', title, author: '', duration: 0 };
  }

  if (/login|signin|captcha/i.test(html.slice(0, 2000))) {
    throw new Error('VK requires authorization for this video');
  }
  throw new Error('VK: no playable stream found on page');
}

export default async function handler(request, response) {
  const { action, id } = request.query;

  try {
    if (action === 'stream' && id) {
      const stream = await vkStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (stream) or id parameter');
  } catch (err) {
    return fail(response, `vk: ${err.message || 'internal error'}`, 502);
  }
}
