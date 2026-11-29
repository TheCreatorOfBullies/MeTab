import { useEffect, useState } from 'react';

/**
 * Прогнозируемая подпись для локального заглушки постеров:
 * градиент + первые буквы названия. Используется, если внешний
 * превью не загрузился ( picsum.photos и т.п. недоступны).
 */
function placeholderDataUri(title) {
  const initials = (title || '?').slice(0, 2).toUpperCase();
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="360">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#2a2f3a"/>
          <stop offset="1" stop-color="#11141b"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#g)"/>
      <text x="50%" y="50%" font-family="system-ui, sans-serif" font-size="72"
            font-weight="700" fill="#ffffff" fill-opacity="0.85"
            text-anchor="middle" dominant-baseline="middle">${initials}</text>
    </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

/**
 * Превью ролика с отказом на локальную подставку при ошибке загрузки.
 */
export default function Thumb({ title, src, alt, className }) {
  const [errored, setErrored] = useState(false);

  // Сбрасываем ошибку, когда меняется источник (например, при смене ролика)
  useEffect(() => {
    setErrored(false);
  }, [src]);

  const finalSrc = errored ? placeholderDataUri(title) : src;

  return (
    <img
      className={className}
      src={finalSrc}
      alt={alt || title}
      loading="lazy"
      onError={() => setErrored(true)}
    />
  );
}

export function thumbnailUrl(videoId, width = 640, height = 360) {
  // Детерминированные превью: каждый ролик имеет стабильную картинку.
  return `https://picsum.photos/seed/metatube-${videoId}/${width}/${height}`;
}
