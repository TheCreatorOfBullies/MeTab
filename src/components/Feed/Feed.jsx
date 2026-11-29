import { useEffect, useMemo, useState } from 'react';
import { Film, Tv } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import VideoCard from './VideoCard.jsx';
import CategoryChips from '../common/CategoryChips.jsx';

/**
 * Лента. Формируется из двух источников:
 *  - «Просмотренные» — история просмотров (по тумблеру «Формировать ленту»);
 *  - «Из запросов» — результаты сохранённых поисков (по тумблеру
 *    «Сохранять результаты поиска»). Первый запрос формирует секцию,
 *    последующие запросы пополняют её.
 * Обе секции фильтруются по категориям.
 */
export default function Feed({ initialCategory = 'all' }) {
  const { t, settings, watchHistory, searchLibrary } = useAppContext();
  const [category, setCategory] = useState(initialCategory);

  // Следим за категорией из маршрута (#/feed?cat=movies)
  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const filterByCat = (videos) =>
    category === 'all' ? videos : videos.filter((v) => v.category === category);

  const watchedVideos = useMemo(
    () => (settings.formFeed ? watchHistory.map((h) => h.video) : []),
    [settings.formFeed, watchHistory],
  );

  // Объединение всех сохранённых запросов (дубликаты по id убираются)
  const searchedVideos = useMemo(() => {
    if (!settings.persistSearchResults) return [];
    const seen = new Set();
    const merged = [];
    for (const entry of searchLibrary) {
      for (const video of entry.videos) {
        if (!seen.has(video.id)) {
          seen.add(video.id);
          merged.push(video);
        }
      }
    }
    return merged;
  }, [settings.persistSearchResults, searchLibrary]);

  const watchedFiltered = filterByCat(watchedVideos);
  const searchedFiltered = filterByCat(searchedVideos);

  const isEmpty = watchedFiltered.length === 0 && searchedFiltered.length === 0;

  return (
    <div className="page">
      <h1 className="page__title">
        <Tv size={20} className="page__title-icon" /> {t('feed.title')}
      </h1>

      {(watchedVideos.length > 0 || searchedVideos.length > 0) && (
        <CategoryChips value={category} onChange={setCategory} />
      )}

      {isEmpty ? (
        <div className="empty">
          <Film size={40} />
          <p className="empty__title">{t('feed.empty')}</p>
          <p className="empty__hint">{t('feed.emptyHint')}</p>
        </div>
      ) : (
        <div className="feed-sections">
          {watchedFiltered.length > 0 && (
            <section className="feed-section">
              <h2 className="feed-section__title">
                {t('feed.fromWatched')} <span className="feed-section__count">{watchedFiltered.length}</span>
              </h2>
              <div className="grid">
                {watchedFiltered.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            </section>
          )}

          {searchedFiltered.length > 0 && (
            <section className="feed-section">
              <h2 className="feed-section__title">
                {t('feed.fromSearch')} <span className="feed-section__count">{searchedFiltered.length}</span>
              </h2>
              <div className="grid">
                {searchedFiltered.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
