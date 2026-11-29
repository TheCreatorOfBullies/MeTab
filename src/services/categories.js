/**
 * Категории видео. У каждого ролика — один тег из этого списка,
 * фильтр по категориям применяется в ленте.
 */
export const CATEGORIES = [
  { id: 'entertainment', labelKey: 'cat.entertainment' },
  { id: 'movies', labelKey: 'cat.movies' },
  { id: 'music', labelKey: 'cat.music' },
  { id: 'other', labelKey: 'cat.other' },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

/**
 * Гэзетный тег для контента реальных провайдеров (YouTube и другие),
 * у которых в ответе нет явной категории. По лексике названия/тегов.
 */
export function guessCategory(title, tags = []) {
  const text = `${title || ''} ${(tags || []).join(' ')}`.toLowerCase();

  if (
    /\b(клип|треки?|альбоми?|песн|песня|музык|song|album|clip|music|track)/.test(text) ||
    text.includes('официальный клип')
  ) {
    return 'music';
  }
  if (
    /\b(фильм|сериал|сезон|эпизод|трейлер|кино|movie|series|season|episode|trailer)/.test(text)
  ) {
    return 'movies';
  }
  if (
    /\b(игра|игр|гейм|game|прохожден|обзор|смотреть|review)/.test(text)
  ) {
    return 'entertainment';
  }
  return 'other';
}
