/**
 * Internet Archive integration (Vercel Serverless Function).
 *
 * archive.org — открытый архив с публичным API (без ключей),
 * включая фильмы и старые видео.
 *
 * action=search&q=...     — advancedsearch.php (фильмы/видео)
 * action=browse&page=...  — лента: вращение запросов, сортировка по
 *                           загрузкам
 * action=stream&id=...    — metadata/{identifier} → прямой mp4-файл
 */

import { fail, json, pickQuery, USER_AGENT } from './_shared.js';

async function iaSearch(query, sortByDownloads = false) {
  const q = encodeURIComponent(`${query} AND mediatype:(movies OR video)`);
  const sort = sortByDownloads ? '&sort[]=downloads+desc' : '';
  const url = `https://archive.org/advancedsearch.php?q=${q}&fl[]=identifier&fl[]=title&fl[]=downloads&fl[]=created&rows=24&page=1&output=json${sort}`;

  const resp = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
  if (!resp.ok) throw new Error(`Archive search: HTTP ${resp.status}`);
  const data = await resp.json();

  const docs = data?.response?.docs || [];
  const videos = [];
  for (const doc of docs) {
    if (!doc.identifier) continue;
    videos.push({
      id: `archive_${doc.identifier}`,
      provider: 'archive',
      title: doc.title || doc.identifier,
      author: 'Internet Archive',
      category: 'movies',
      duration: 0,
      views: Number(doc.downloads) || 0,
      daysAgo: doc.created
        ? Math.max(0, Math.floor((Date.now() - new Date(doc.created).getTime()) / 86400000))
        : 365,
      thumbnail: `https://archive.org/services/img/${doc.identifier}`,
      playback: null,
    });
  }
  if (videos.length === 0) throw new Error('Archive: no video items found');
  return videos;
}

async function iaStream(identifier) {
  const resp = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}`, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
  });
  if (!resp.ok) throw new Error(`Archive metadata: HTTP ${resp.status}`);
  const data = await resp.json();

  const files = (data.files || []).filter(
    (f) => f.name && /\.(mp4|webm)$/i.test(f.name) && f.name !== 'thumbnail.jpg',
  );
  const mp4 = files.filter((f) => /\.mp4$/i.test(f.name));
  const chosen =
    mp4.find((f) => /480p|v480/i.test(f.name)) ||
    mp4[mp4.length - 1] ||
    files[files.length - 1];
  if (!chosen) throw new Error('Archive: no playable file found');

  const url = `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(chosen.name)}`;
  return {
    url,
    type: /\.webm$/i.test(chosen.name) ? 'webm' : 'mp4',
    title: data.metadata?.title || identifier,
    author: data.metadata?.creator || 'Internet Archive',
    duration: 0,
  };
}

export default async function handler(request, response) {
  const { action, q, id, page, category } = request.query;

  try {
    if (action === 'search' && q) {
      const videos = await iaSearch(String(q));
      return json(response, { videos });
    }
    if (action === 'browse') {
      const videos = await iaSearch(pickQuery(Number(page) || 0, category || 'other'), true);
      return json(response, { videos });
    }
    if (action === 'stream' && id) {
      const stream = await iaStream(String(id));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|browse|stream) or parameters');
  } catch (err) {
    return fail(response, `archive: ${err.message || 'internal error'}`, 502);
  }
}
