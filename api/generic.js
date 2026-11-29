/**
 * Generic hostings adapter (Vercel Serverless Function).
 *
 * Для кино-хостингов, структура которых меняется, реализован
 * универсальный извлекатель по конфигурации сайта:
 *
 *   SITES[site] = {
 *     name,
 *     searchUrl: (query) => string,   // страница поиска
 *     linkPattern: RegExp             // как искать ссылки на ролики в HTML поиска
 *   }
 *
 * action=search&site=&q=  — страница поиска → список видео с pageUrl
 * action=browse&site=&...  — лента: вращение запросов
 * action=stream&site=&url= — страница ролика → прямой mp4/m3u8-URL
 *
 * Пресеты — универсальный извлекатель, не зависящий от конкретного
 * JSON: ищем <video src>, mp4/m3u8 в JSON и ссылки. При сбое — явная
 * ошибка. Добавить свой сайт — добавить строку в SITES.
 */

import { fail, json, pickQuery, unescapeJsonString, USER_AGENT } from './_shared.js';

const SITES = {
  vidoza: {
    name: 'Vidoza',
    searchUrl: (q) => `https://vidoza.net/search.html?q=${encodeURIComponent(q)}`,
    linkPattern: /\/video\/\d+/i,
  },
  vidfrac: {
    name: 'Vidfrac',
    searchUrl: (q) => `https://vidfrac.com/search?q=${encodeURIComponent(q)}`,
    linkPattern: /\/(?:video|watch)\/[^"'\s]+/i,
  },
  videoklub: {
    name: 'VideoKlub',
    searchUrl: (q) => `https://videoklub.ru/search?q=${encodeURIComponent(q)}`,
    linkPattern: /\/video\/\d+/i,
  },
};

function resolveUrl(href, base) {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}

async function genericSearch(site, query) {
  const config = SITES[site];
  if (!config) throw new Error(`unknown site: ${site}`);

  const resp = await fetch(config.searchUrl(query), {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html' },
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const html = await resp.text();

  const videos = [];
  const seen = new Set();

  // Заголовки из тегов <a> + совпадение с linkPattern
  const anchors = html.match(/<a[^>]+href="([^"]+)"[^>]*>([^<]{3,})<\/a>/gi) || [];
  for (const anchor of anchors) {
    const hrefMatch = anchor.match(/href="([^"]+)"/i);
    const textMatch = anchor.match(/>([^<]{3,})<\/a>/i);
    if (!hrefMatch) continue;
    const href = hrefMatch[1];
    if (!config.linkPattern.test(href)) continue;
    config.linkPattern.lastIndex = 0;

    const url = resolveUrl(href, config.searchUrl(''));
    if (seen.has(url)) continue;
    seen.add(url);

    const title = textMatch
      ? unescapeJsonString(textMatch[1].trim())
      : `${config.name} video`;

    videos.push({
      id: `${site}_${Buffer.from(url).toString('base64url').slice(0, 16)}`,
      provider: site,
      title,
      author: config.name,
      category: 'movies',
      duration: 0,
      views: 0,
      daysAgo: 30,
      thumbnail: null,
      playback: null,
      pageUrl: url, // для stream-шага
    });
  }

  if (videos.length === 0) {
    throw new Error(`${config.name}: search page parsed, no video links found`);
  }
  return videos;
}

/** Универсальное извлечение потока: video src, JSON mp4, m3u8. */
async function genericStream(url) {
  const resp = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,video/*,*/*' },
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const html = await resp.text();

  const title =
    html.match(/<title>([^<]+)<\/title>/)?.[1]?.replace(/\s*—\s*.*$/, '') || 'Video';

  const patterns = [
    /<video[^>]+src="(https?:\/\/[^"]+)"/i,
    /"(?:videoUrl|cdnUrl|mp4_url|url)"\s*:\s*"(https?:\/\/[^"]+\.(?:mp4|m3u8)[^"]*)"/i,
    /"(https?:\/\/[^"]+\.(?:mp4|m3u8)[^"]*)"/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m) {
      const u = m[1].replace(/\\u002F/g, '/').replace(/\\\//g, '/');
      return { url: u, type: u.endsWith('.m3u8') ? 'hls' : 'mp4', title, author: '', duration: 0 };
    }
  }

  throw new Error('generic: no playable stream found on page');
}

export default async function handler(request, response) {
  const { action, site, q, url, page, category } = request.query;

  try {
    if (action === 'search' && site && q) {
      const videos = await genericSearch(String(site), String(q));
      return json(response, { videos });
    }
    if (action === 'browse' && site) {
      const videos = await genericSearch(
        String(site),
        pickQuery(Number(page) || 0, category || 'movies'),
      );
      return json(response, { videos });
    }
    if (action === 'stream' && site && url) {
      const stream = await genericStream(String(url));
      return json(response, stream);
    }
    return fail(response, 'missing action (search|browse|stream) or parameters');
  } catch (err) {
    return fail(response, `generic(${site}): ${err.message || 'internal error'}`, 502);
  }
}
