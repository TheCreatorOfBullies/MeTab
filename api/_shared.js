/**
 * Общие утилиты для серверных прокси (api/*.js).
 */

export function json(res, data, status = 200) {
  res.status(status).json(data);
}

export function fail(res, message, status = 400) {
  res.status(status).json({ error: message });
}

export const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

/** Рекурсивный поиск всех объектов с заданным ключом в JSON. */
export function findAll(obj, key, found = []) {
  if (!obj || typeof obj !== 'object') return found;
  if (Array.isArray(obj)) {
    for (const item of obj) findAll(item, key, found);
    return found;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (k === key) found.push(v);
    if (v && typeof v === 'object') findAll(v, key, found);
  }
  return found;
}

/** «10:24» или «1:02:03» → секунды. */
export function parseDuration(text) {
  if (!text) return 0;
  const parts = String(text).split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** «1,2 млн просмотров» / «842K views» → число. */
export function parseViews(text) {
  if (!text) return 0;
  const m = String(text).replace(/[^\d.,]/g, '').match(/([\d.,]+)/);
  if (!m) return 0;
  const num = Number(m[1].replace(/[.,]/g, '.'));
  const lower = String(text).toLowerCase();
  if (lower.includes('млр') || lower.includes('billion')) return Math.round(num * 1e9);
  if (lower.includes('мл') || lower.includes('million')) return Math.round(num * 1e6);
  if (lower.includes('тс') || lower.includes('thousand')) return Math.round(num * 1e3);
  return Math.round(num);
}

/** «2 дня назад» / «2 weeks ago» → дни. */
export function parseDaysAgo(text) {
  if (!text) return 30;
  const m = String(text).match(/(?:(\d+)\s*(?:день|дня|дней|day|days|week|weeks))/i);
  if (!m) return 30;
  const n = Number(m[1]);
  return String(m[2]).toLowerCase().startsWith('week') ? n * 7 : n;
}

/** Строка без экранирования из JSON-подобного текста. */
export function unescapeJsonString(s) {
  return s.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

/**
 * Возвращает все found[key] в тексте, сохраняя порядок вхождения
 * (balanced-brace scan от открывающей скобки).
 */
export function extractAll(text, key) {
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

/**
 * Популярные запросы для «ленты» (browse) провайдеров,
 * которые не имеют публичного feed API: страницы по вращению.
 */
export function popularQueries(category) {
  const base = {
    music: ['музыка', 'клип', 'песня', 'concert'],
    movies: ['фильм', 'трейлер', 'сериал', 'movie'],
    entertainment: ['игра', 'обзор', 'game', 'геймер'],
    other: ['документал', 'развлечения', 'документы'],
  };
  return base[category] || base.other;
}

export function pickQuery(page, category) {
  const list = popularQueries(category);
  return list[page % list.length];
}
