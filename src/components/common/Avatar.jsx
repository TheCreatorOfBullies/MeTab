import { useAppContext, useAvatarUrl } from '../../context/AppContext.jsx';

/**
 * Круглая аватарка: если есть загруженный файл — его обложка,
 * иначе — буква ника на цвете из настроек.
 */
export default function Avatar({ url, color, name, size = 48, className = '' }) {
  if (url) {
    return (
      <img
        src={url}
        alt={name || 'avatar'}
        className={`avatar ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  const initial = (name || '?').trim().slice(0, 1).toUpperCase();
  return (
    <div
      className={`avatar avatar--placeholder ${className}`}
      style={{ width: size, height: size, background: color || 'var(--accent)' }}
    >
      {initial}
    </div>
  );
}

/** Хук-обёртка: подхватывает URL автара из контекста. */
export function useProfileAvatar() {
  const { settings } = useAppContext();
  const url = useAvatarUrl();
  return { url, color: settings.avatarColor, name: settings.nickname };
}
