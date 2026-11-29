import { useEffect, useState } from 'react';

/**
 * Минимальный роутер на хэшах (#/path?query=...).
 *
 * Выбран вместо react-router: при разворачивании на Vercel не нужно
 * настраивать перенаправление для вложенных маршрутов, а ссылки
 * остаются передаваемыми (#/watch?v=yt-001).
 */

export function parseHash(hash) {
  const raw = (hash || '').replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const path = pathPart || '/';
  const params = {};
  if (queryPart) {
    for (const pair of queryPart.split('&')) {
      const [key, value] = pair.split('=');
      if (key) params[decodeURIComponent(key)] = decodeURIComponent(value ?? '');
    }
  }
  if (path.startsWith('/search')) return { name: 'search', params };
  if (path.startsWith('/watch')) return { name: 'watch', params };
  if (path.startsWith('/history')) return { name: 'history', params };
  if (path.startsWith('/watchlater')) return { name: 'watchlater', params };
  if (path.startsWith('/player')) return { name: 'player', params };
  if (path.startsWith('/settings')) return { name: 'settings', params };
  return { name: 'feed', params };
}

export function buildUrl(path, params = {}) {
  const query = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return `#${path}${query ? `?${query}` : ''}`;
}

export function navigate(path, params) {
  window.location.hash = buildUrl(path, params);
}

/**
 * Назад: используется кнопкой «назад» на странице просмотра.
 * Возвращает на предыдущую страницу (например, к результатам поиска),
 * а если зеркала нет — на ленту.
 */
export function goBack() {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    navigate('/feed');
  }
}

export function useHashRoute() {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      // Прокрутка вверх при смене страницы
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
