/**
 * Демо-каталог видео.
 *
 * Это место, где в реальном проекте лежат данные, полученные от провайдеров
 * хостингов (см. src/services/providers/). Пока храним статичный набор, чтобы
 * искать, формировать ленту и воспроизводить видео без бэкенда.
 *
 * Поле `playback` описывает, как плеер должен разыграть ролик:
 *  - { type: 'mp4', url }   — прямой файл, воспроизводится без рекламы
 *  - { type: 'hls', url }   — поток m3u8, через hls.js
 *  - { type: 'proxy', url } — поток, который нужно прогонять через наш прокси
 *                              (api/stream.js), если хостинг отдаёт с CORS
 */

const SAMPLE = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/';

export const videos = [
  // ───────────────────────── YouTube ─────────────────────────
  {
    id: 'yt-001',
    provider: 'youtube',
    title: 'Большой кексон: чтение кода на утро',
    author: 'Кино Машина',
    duration: 612,
    views: 1284000,
    daysAgo: 2,
    playback: { type: 'mp4', url: SAMPLE + 'BigBuckBunny.mp4' },
  },
  {
    id: 'yt-002',
    provider: 'youtube',
    title: 'Обзор нового смартфона: честный тест на батарею',
    author: 'TechReview Ru',
    duration: 934,
    views: 842000,
    daysAgo: 5,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerBlazes.mp4' },
  },
  {
    id: 'yt-003',
    provider: 'youtube',
    title: 'Топ-10 фильмов 2025 года, которые стоит посмотреть',
    author: 'Кино Машина',
    duration: 1450,
    views: 3100000,
    daysAgo: 9,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerEscapes.mp4' },
  },
  {
    id: 'yt-004',
    provider: 'youtube',
    title: 'Как я шутил над интервью с основателем студии',
    author: 'GameLab',
    duration: 760,
    views: 512000,
    daysAgo: 14,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerFun.mp4' },
  },
  {
    id: 'yt-005',
    provider: 'youtube',
    title: 'Документал: история космической программы',
    author: 'Документальный мир',
    duration: 2100,
    views: 990000,
    daysAgo: 21,
    playback: { type: 'mp4', url: SAMPLE + 'ElephantsDream.mp4' },
  },
  {
    id: 'yt-006',
    provider: 'youtube',
    title: 'Прогулка по ночному городу на вертолёте',
    author: 'Путешествия с Анной',
    duration: 540,
    views: 430000,
    daysAgo: 30,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerJoyrides.mp4' },
  },

  // ───────────────────────── RuTube ─────────────────────────
  {
    id: 'rt-001',
    provider: 'rutube',
    title: 'Трейлер сериала «Станция ночей»',
    author: 'Кино Машина',
    duration: 185,
    views: 2210000,
    daysAgo: 1,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerMeltdowns.mp4' },
  },
  {
    id: 'rt-002',
    provider: 'rutube',
    title: 'Концерт в московском зале: полная запись',
    author: 'Музыкальный архив',
    duration: 4820,
    views: 780000,
    daysAgo: 7,
    playback: { type: 'hls', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' },
  },
  {
    id: 'rt-003',
    provider: 'rutube',
    title: 'Уроки гитары для начинающих',
    author: 'Музыкальный архив',
    duration: 1320,
    views: 340000,
    daysAgo: 18,
    playback: { type: 'mp4', url: SAMPLE + 'Sintel.mp4' },
  },
  {
    id: 'rt-004',
    provider: 'rutube',
    title: 'Документальный фильм о снежных горах',
    author: 'Документальный мир',
    duration: 3300,
    views: 610000,
    daysAgo: 40,
    playback: { type: 'hls', url: 'https://test-streams.mux.dev/test_001/stream.m3u8' },
  },

  // ───────────────────────── VK Video ─────────────────────────
  {
    id: 'vk-001',
    provider: 'vk',
    title: 'Смешные коты: подборка на 5 минут',
    author: 'Добрые новости',
    duration: 320,
    views: 4200000,
    daysAgo: 3,
    playback: { type: 'mp4', url: SAMPLE + 'TearsOfSteel.mp4' },
  },
  {
    id: 'vk-002',
    provider: 'vk',
    title: 'Мастер-класс по рисованию акварелью',
    author: 'Художница Олена',
    duration: 1750,
    views: 270000,
    daysAgo: 11,
    playback: { type: 'mp4', url: SAMPLE + 'SubaruOutbackOnStreetAndDirt.mp4' },
  },
  {
    id: 'vk-003',
    provider: 'vk',
    title: 'Готовим пасту карбонара: простой рецепт',
    author: 'Кухня без затрат',
    duration: 410,
    views: 1950000,
    daysAgo: 16,
    playback: { type: 'mp4', url: SAMPLE + 'VolkswagenGTIReview.mp4' },
  },
  {
    id: 'vk-004',
    provider: 'vk',
    title: 'Обзор авто: тест-драйв за один день',
    author: 'TechReview Ru',
    duration: 880,
    views: 620000,
    daysAgo: 25,
    playback: { type: 'mp4', url: SAMPLE + 'WeAreGoingOnBullrun.mp4' },
  },

  // ───────────────────────── OK (Одноклассники) ─────────────────────────
  {
    id: 'ok-001',
    provider: 'ok',
    title: 'Утренняя зарядка: 15 минут для бодрости',
    author: 'Спортивный клуб',
    duration: 900,
    views: 150000,
    daysAgo: 6,
    playback: { type: 'mp4', url: SAMPLE + 'WhatCarCanYouGetForAGrand.mp4' },
  },
  {
    id: 'ok-002',
    provider: 'ok',
    title: 'Крафтовое пиво: процесс производства',
    author: 'Ручная работа',
    duration: 1240,
    views: 98000,
    daysAgo: 33,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerJoyrides.mp4' },
  },

  // ───────────────────────── Patreon ─────────────────────────
  {
    id: 'pt-001',
    provider: 'patreon',
    title: 'Эксклюзив: закулисье студии анимации',
    author: 'Digital Frontier',
    duration: 2100,
    views: 45000,
    daysAgo: 8,
    playback: { type: 'mp4', url: SAMPLE + 'BigBuckBunny.mp4' },
  },
  {
    id: 'pt-002',
    provider: 'patreon',
    title: 'Лекции по дизайну интерфейсов, битва 1',
    author: 'Digital Frontier',
    duration: 3600,
    views: 32000,
    daysAgo: 19,
    playback: { type: 'mp4', url: SAMPLE + 'ElephantsDream.mp4' },
  },

  // ───────────────────────── Открытые хостинги (сериалы/фильмы) ─────────────────────────
  {
    id: 'h-001',
    provider: 'hosting',
    title: 'Сериал «Станция ночей», 1 сезон, 1 серия',
    author: 'Кино Машина',
    duration: 2730,
    views: 5400000,
    daysAgo: 4,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerBlazes.mp4' },
  },
  {
    id: 'h-002',
    provider: 'hosting',
    title: 'Фильм «Последний рейс» в хорошем качестве',
    author: 'Кино Машина',
    duration: 5400,
    views: 8900000,
    daysAgo: 12,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerEscapes.mp4' },
  },
  {
    id: 'h-003',
    provider: 'hosting',
    title: 'Аниме-сериал «Звёздный берег», 1 серия',
    author: 'AnimeLab',
    duration: 1440,
    views: 1230000,
    daysAgo: 20,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerFun.mp4' },
  },
  {
    id: 'h-004',
    provider: 'hosting',
    title: 'Трейлер приключенческого фильма «Волчий тропе»',
    author: 'AnimeLab',
    duration: 150,
    views: 3400000,
    daysAgo: 28,
    playback: { type: 'mp4', url: SAMPLE + 'ForBiggerMeltdowns.mp4' },
  },
];

export function findVideoById(id) {
  return videos.find((v) => v.id === id) || null;
}
