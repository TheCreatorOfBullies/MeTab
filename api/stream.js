/**
 * Общий прокси для видео-потоков (Vercel Serverless Function).
 *
 * Зачем нужен: хостинги отдают потоки с CORS-ограничениями, и прямой
 * <video> из браузера их не воспроизведёт. Прокси передаёт видео-данные
 * клиенту и поддерживает Range-запросы (206) — без этого прокрутка
 * к концу файла часто не работает.
 *
 * STARTING POINT: перед масштабированием нужно добавить whitelist
 * разрешённых хостов и продумать кэширование (лимиты Vercel).
 */

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

export default async function handler(request, response) {
  const { url } = request.query;

  if (!url || typeof url !== 'string') {
    response.status(400).json({ error: 'missing url parameter' });
    return;
  }

  let target;
  try {
    target = new URL(url);
  } catch {
    response.status(400).json({ error: 'invalid url' });
    return;
  }

  if (!ALLOWED_PROTOCOLS.has(target.protocol)) {
    response.status(400).json({ error: 'protocol not allowed' });
    return;
  }

  // TODO: добавить whitelist разрешённых хостов перед реальным использованием
  const headers = {
    'User-Agent': 'MetaTube/1.0 (personal aggregator)',
    Accept: request.headers.accept || '*/*',
  };
  if (request.headers.range) headers.Range = request.headers.range;

  const upstream = await fetch(target.toString(), { headers });

  if (!upstream.body) {
    response.status(upstream.status).json({ error: 'upstream returned no body' });
    return;
  }

  response.status(upstream.status);
  upstream.headers.forEach((value, key) => {
    if (
      [
        'content-encoding',
        'content-length',
        'transfer-encoding',
        'connection',
        'content-range',
      ].includes(key.toLowerCase())
    ) {
      // content-range передаём только для 206
      if (key.toLowerCase() === 'content-range' && upstream.status === 206) return;
      return;
    }
    try {
      response.setHeader(key, value);
    } catch {
      /* ignore unsafe header */
    }
  });
  response.setHeader('Access-Control-Allow-Origin', '*');

  // Прокидываем поток клиенту chunk по chunk
  const reader = upstream.body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      response.write(value);
    }
  } finally {
    response.end();
  }
}
