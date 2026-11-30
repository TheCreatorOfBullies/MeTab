import { useEffect, useMemo, useState } from 'react';
import { Film, Infinity as InfinityIcon, Sparkles, Tv } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { useMedia } from '../../context/MediaContext.jsx';
import { videos as catalogVideos } from '../../data/mockCatalog.js';
import { useFeed } from '../../hooks/useFeed.js';
import {
  buildInterests,
  getPopular,
  getRecommendations,
  hasInterests,
} from '../../services/recommendations.js';
import VideoCard from './VideoCard.jsx';
import CategoryChips from '../common/CategoryChips.jsx';

/**
 * Лента.
 *  - В режиме «рекомендации» и без запроса — aggregated browse-лента:
 *    видео из всех хостингов с бесконечной прокруткой
 *    (каждая следующая страница грузится при скролле до конца).
 *  - Рекомендации по интересам — секции выше ленты (категории/авторы/
 *    запросы/музыка из медиатеки, исключая просмотренные).
 *  - Под ними — память запросов и просмотренные (вторичные секции).
 */
export default function Feed({ initialCategory = 'all' }) {
  const { t, settings, watchHistory, watchLater, searchLibrary } = useAppContext();
  const { tracks: libraryTracks } = useMedia();
  const [category, setCategory] = useState(initialCategory);

  // Следим за категорией из маршрута (#/feed?cat=movies)
  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  const feedCategory = category === 'all' ? 'other' : category;
  const { videos, loading, loadingMore, hasMore, error, loadMore } = useFeed({
    category: feedCategory,
  });

  const filterByCat = (videos) =>
    category === 'all' ? videos : videos.filter((v) => v.category === category);

  // ——— Рекомендации по интересам ———
  const recommendations = useMemo(() => {
    const pool = [...catalogVideos, ...searchLibrary.flatMap((e) => e.videos)];
    const interests = buildInterests({
      watchHistory,
      watchLater,
      searchLibrary,
      libraryTracks,
    });

    if (!hasInterests(interests)) {
      return { section: t('rec.popular'), items: getPopular(pool) };
    }
    const recs = getRecommendations({ pool, interests, watchHistory, watchLater });
    return { section: t('rec.title'), items: recs };
  }, [watchHistory, watchLater, searchLibrary, libraryTracks, t]);

  const recFiltered = filterByCat(recommendations.items);

  // ——— Вторичные секции ———
  const watchedVideos = useMemo(
    () => (settings.formFeed ? watchHistory.map((h) => h.video) : []),
    [settings.formFeed, watchHistory],
  );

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

  const hasSecondary = watchedFiltered.length > 0 || searchedFiltered.length > 0;

  return (
    <div className="page">
      <h1 className="page__title">
        <Tv size={20} className="page__title-icon" /> {t('feed.title')}
      </h1>

      <CategoryChips value={category} onChange={setCategory} />

      <div className="feed-sections">
        <section className="feed-section">
          <h2 className="feed-section__title feed-section__title--rec">
            <Sparkles size={17} /> {recommendations.section}
            <span className="feed-section__count">{recFiltered.length}</span>
          </h2>

          {recFiltered.length > 0 ? (
            <div className="grid">
              {recFiltered.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <Film size={40} />
              <p className="empty__title">{t('rec.empty')}</p>
              <p className="empty__hint">{t('rec.emptyHint')}</p>
            </div>
          )}
        </section>

        {/* ——— Основная лента: все хостинги, бесконечная прокрутка ——— */}
        <section className="feed-section">
          <h2 className="feed-section__title">
            <InfinityIcon size={17} /> {t('feed.browseTitle')}
            <span className="feed-section__count">{videos.length}</span>
          </h2>

          {loading ? (
            <div className="grid">
              {Array.from({ length: 8 }).map((_, i) => (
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
              <Film size={40} />
              <p className="empty__title">{t('feed.loadError')}</p>
              <p className="empty__hint">{String(error)}</p>
            </div>
          ) : videos.length > 0 ? (
            <>
              <div className="grid">
                {videos.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
              <div className="feed__sentinel" ref={loadMore}>
                {loadingMore && <p className="feed__more">{t('feed.loadingMore')}…</p>}
                {!hasMore && !loadingMore && (
                  <p className="feed__more">{t('feed.end')}</p>
                )}
              </div>
            </>
          ) : (
            <div className="empty">
              <Film size={40} />
              <p className="empty__title">{t('feed.browseEmpty')}</p>
              <p className="empty__hint">{t('feed.browseEmptyHint')}</p>
            </div>
          )}
        </section>

        {hasSecondary && (
          <>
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
          </>
        )}
      </div>
    </div>
  );
}
