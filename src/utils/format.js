/** Форматирование числа просмотров: 1234567 → «1,2 млн». */
export function formatViews(views) {
  if (views == null) return '';
  if (views >= 1_000_000) return `${(views / 1_000_000).toFixed(1).replace('.0', '')} млн`;
  if (views >= 1_000) return `${Math.round(views / 1_000)} тыс.`;
  return String(views);
}

/** секунды → «10:24». */
export function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** дни с момента публикации → «3 дня назад» / «сегодня». */
export function timeAgo(daysAgo, t) {
  if (daysAgo <= 0) return t('watch.today');
  const days = Math.round(daysAgo);
  if (days === 1) return days + ' ' + t('watch.daysAgo').split(' ')[0];
  return `${days} ${t('watch.daysAgo')}`;
}

/** Процент просмотра истории для отображения. */
export function formatProgress(progress) {
  const pct = Math.round(Math.max(0, Math.min(100, progress)) * 100);
  return `${pct}%`;
}
