import { guessCategory } from './categories.js';

/**
 * Движок рекомендаций по интересам.
 *
 * Интересы собираются из всего, что мы знаем о пользователе:
 * просмотры, «Смотреть позже», записи поиска, медиатека (исполнители).
 * Рекомендации — это видео, соответствующие интересам, сортируемые
 * по релевантности, популярности и новизне. Просмотренные ролики
 * не попадают в рекомендации.
 */

/** Формирует профиль интересов в виде весов по категориям/авторам/хостингам/словам. */
export function buildInterests({
  watchHistory = [],
  watchLater = [],
  searchLibrary = [],
  libraryTracks = [],
}) {
  const categories = new Map();
  const authors = new Map();
  const providers = new Map();
  const keywords = new Map();

  const bump = (map, key, weight) => {
    if (!key) return;
    map.set(key, (map.get(key) || 0) + weight);
  };

  // Просмотры — весят больше, чем «Смотреть позже»
  for (const entry of watchHistory) {
    const v = entry.video;
    if (!v) continue;
    bump(categories, v.category, 3 + (entry.progress || 0));
    bump(authors, v.author, 2);
    bump(providers, v.provider, 1);
  }

  for (const entry of watchLater) {
    const v = entry.video;
    if (!v) continue;
    bump(categories, v.category, 2);
    bump(authors, v.author, 1);
  }

  // Записи поиска — слова запроса и его гэзетная категория
  for (const entry of searchLibrary) {
    for (const word of String(entry.query || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2)) {
      bump(keywords, word, 1);
    }
    bump(categories, guessCategory(entry.query), 2);
  }

  // Медиатека — исполнители как интересы
  for (const track of libraryTracks) {
    bump(authors, track.artist, 2);
  }

  return { categories, authors, providers, keywords };
}

/** Считает, есть ли интересы (показов накатали достаточно). */
export function hasInterests(interests) {
  return (
    interests.categories.size > 0 ||
    interests.authors.size > 0 ||
    interests.keywords.size > 0
  );
}

/**
 * Рекомендации по интересам из заданного пула кандидатов.
 * Просмотренные и сохранённые ролики исключаются.
 */
export function getRecommendations(
  { pool = [], interests = {}, watchHistory = [], watchLater = [] },
  limit = 24,
) {
  const seenIds = new Set(
    [...watchHistory, ...watchLater].map((h) => h.video?.id).filter(Boolean),
  );

  const scored = [];
  for (const v of pool) {
    if (seenIds.has(v.id)) continue;

    let score = 0;
    if (v.category && interests.categories?.has(v.category)) {
      score += 4 * interests.categories.get(v.category);
    }
    if (v.author && interests.authors?.has(v.author)) {
      score += 3 * interests.authors.get(v.author);
    }
    if (v.provider && interests.providers?.has(v.provider)) {
      score += 1;
    }

    const title = (v.title || '').toLowerCase();
    for (const [word, weight] of interests.keywords || []) {
      if (title.includes(word)) score += weight;
    }

    // Популярность и новизна как мягкие бонусы
    score += Math.log10(Math.max(1, v.views || 1)) * 2;
    score += Math.max(0, 3 - (v.daysAgo || 30) / 10);

    if (score <= 0) continue;
    scored.push({ ...v, recScore: score });
  }

  return scored
    .sort(
      (a, b) =>
        b.recScore - a.recScore ||
        b.views - a.views ||
        (a.daysAgo || 30) - (b.daysAgo || 30),
    )
    .slice(0, limit);
}

/** Популярное — когда интересов пока нет. */
export function getPopular(pool = [], limit = 24) {
  return [...pool]
    .sort((a, b) => b.views - a.views || (a.daysAgo || 30) - (b.daysAgo || 30))
    .slice(0, limit);
}
