/**
 * Серверный прокси для видео-потоков (Vercel Serverless Function).
 *
 * Зачем нужен: многие хостинги отдают потоки с CORS-ограничениями, и
 * прямой <video> из браузера их не воспроизведёт. Этот прокси принимает
 * запрос /api/stream?url=<encoded> и передаёт видео-данные клиенту.
 *
 * Это STARTING POINT: перед real-world подключением провайдеров нужно
 *  — ограничить список разрешённых хостингов (whitelist);
 *  — продумать кэширование / объем, т.к. функция на бесплатном тарифе
 *    Vercel имеет лимиты по времени и текущему объёму.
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

  // TODO: добавить whitelist разрешённых хостов перед запуском реальных провайдеров
  const upstream = await fetch(target.toString(), {
    headers: {
      // Задаём UA, чтобы отфильтровать бот-защиту простых хостингов
      'User-Agent': 'MetaTube/1.0 (personal aggregator)',
      Accept: request.headers.accept || '*/*',
    },
  });

  if (!upstream.body) {
    response.status(upstream.status).json({ error: 'upstream returned no body' });
    return;
  }

  response.status(upstream.status);
  upstream.headers.forEach((value, key) => {
    // Не копируем заголовки, которые могут сломать прокси (например, Content-Encoding)
    if (
      ['content-encoding', 'content-length', 'transfer-encoding', 'connection'].includes(
        key.toLowerCase(),
      )
    ) {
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
