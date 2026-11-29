import { useEffect, useRef } from 'react';
import { AlertTriangle, SearchX } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { useSearch } from '../../hooks/useSearch.js';
import VideoCard from '../Feed/VideoCard.jsx';

/**
 * Страница результатов поиска: агрегированный запрос по всем хостингам,
 * выгрузка в виде сетки карточек как у YouTube. Результаты сохраняются
 * в память запросов (ленту), если в настройках включён тумблер.
 */
export default function SearchResults({ query }) {
  const { t, addSearchHistory, saveSearchResults } = useAppContext();
  const { results, loading, error } = useSearch(query);

  const savedQueryRef = useRef(null);

  // Запрос в URL — сразу записываем в историю поиска
  useEffect(() => {
    if (query) addSearchHistory(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Результаты загрузились — сохраняем в память запросов один раз на запрос
  useEffect(() => {
    if (!query || !results.length) return;
    if (savedQueryRef.current === query) return;
    savedQueryRef.current = query;
    saveSearchResults(query, results);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, results]);

  return (
    <div className="page">
      <h1 className="page__title">
        {loading
          ? t('search.placeholder')
          : !error && results.length > 0
            ? t('search.resultsFound', { count: results.length })
            : query}
      </h1>

      {loading ? (
        <div className="grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card card--skeleton">
              <div className="card__thumb skeleton" />
              <div className="card__body">
                <div className="skeleton skeleton--line" />
                <div className="skeleton skeleton--line skeleton--short" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="empty">
          <AlertTriangle size={40} />
          <p className="empty__title">{t('search.error')}</p>
          <p className="empty__hint">{t('search.errorHint')}</p>
          <p className="empty__hint">{String(error.message || error)}</p>
        </div>
      ) : results.length > 0 ? (
        <div className="grid">
          {results.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <SearchX size={40} />
          <p className="empty__title">{t('search.noResults')}</p>
          <p className="empty__hint">{t('search.noResultsHint')}</p>
        </div>
      )}
    </div>
  );
}
