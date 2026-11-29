import { useEffect } from 'react';
import { SearchX } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { useSearch } from '../../hooks/useSearch.js';
import VideoCard from '../Feed/VideoCard.jsx';

/**
 * Страница результатов поиска: агрегированный запрос по всем хостингам,
 * выгрузка в виде сетки карточек как у YouTube.
 */
export default function SearchResults({ query }) {
  const { t, addSearchHistory } = useAppContext();
  const { results, loading } = useSearch(query);

  // Запрос в URL — сразу записываем в историю поиска (если включено)
  useEffect(() => {
    if (query) addSearchHistory(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  return (
    <div className="page">
      <h1 className="page__title">
        {loading
          ? t('search.placeholder')
          : results.length > 0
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
