/**
 * PeerTube integration (Vercel Serverless Function).
 *
 * PeerTube — открытая децентрализованная видеоплатформа с публичным
 * API (без ключей). Делаем запросы к нескольким публичным инстансям.
 *
 * action=search&q=...     — /api/v1/search/videos по всем инстансам
 * action=browse&page=...  — лента: поворот запросов по API
 * action=stream&id=...    — /api/v1/videos/{uuid} → файлы (mp4)
 */

import { fail, json, pickQuery, USER_AGENT } from './_shared.js';

// Публичные инстансы PeerTube (можно добавлять)
const INSTANCES = [
  'https://peertube.laquadrature.net',
  'https://peertube.tux.pizza',
  'https://peertube.kavin.rocks',
];

async function tryInstances(fn) {
  const errors = [];
  for (const inst of INSTANCES) {
    try {
      return await fn(inst);
    } catch (err) {
      errors.push(`${inst}: ${err.message}`);
    }
  }
  throw new Error(`peertube: ${errors[0] || 'no instance available'}`);
}

async function ptSearch(query) {
  const videos = [];
  const seen = new Set();

  const attempt = async (inst) => {
    const resp = await fetch(
      `${inst}/api/v1/search/videos?search=${encodeURIComponent(query)}&count=24&start=0&sort=-createdAt`,
      { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } },
    );
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    for (const v of data.data || []) {
      if (seen.has(v.uuid)) continue;
      seen.add(v.uuid);
      videos.push({
        id: `peertube_${v.uuid}`,
        provider: 'peertube',
        title: v.name || 'PeerTube video',
        author: v.channel?.name || 'PeerTube',
        category: null,
        duration: Number(v.duration) || 0,
        views: Number(v.views) || 0,
        daysAgo: Math.max(0, Math.floor((Date.now() - new Date(v.createdAt).getTime()) / 86400000)),
        thumbnail: v.thumbnailPath
          ? `${inst.replace(/\/$/, '')}${v.thumbnailPath}`
          : null,
        playback: null,
      });
    }
  };

  // Собираем со всех инстансов, которые ответили
  await Promise.all(INSTANCES.map((inst) => attempt(inst).catch(() => {})));

  if (videos.length === 0) {
    throw new Error('PeerTube: no videos found');
  }
  return videos;
}

async function ptStream(uuid) {
  const data = await tryInstances((inst) =>
    fetch(`${inst}/api/v1/videos/${encodeURIComponent(uuid)}`, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }),
  );

  const files = (data.files || []).filter((f) => f.mp4Url);
  // Предпочитаем ~720p, иначе первый файл
  let chosen =
    files.find((f) => f.quality === 720) || files[files.length - 1] || null;
  if (!chosen) throw new Error('PeerTube: no mp4 file found');

  return {
    url: chosen.mp4Url,
    type: 'mp4',
    title: data.name || '',
    author: data.channel?.name || '',
    duration: Number(data.duration) || 0,
  };
}

export default async function handler(request, response) {
  const { action, q, id, page, category } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await ptSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'browse') {
      const videos = await ptSearch(pickQuery(Number(page) || 0, category || 'other'));
      return json(response, { videos });
    }
    if (action === 'stream' && id) {
      const stream = await ptStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|browse|stream) or parameters');
  } catch (err) {
    return fail(response, `peertube: ${err.message || 'internal error'}`, 502);
  }
}
