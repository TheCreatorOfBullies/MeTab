import { useEffect, useMemo, useState } from 'react';
import { Film, Sparkles, Tv } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { useMedia } from '../../context/MediaContext.jsx';
import { videos as catalogVideos } from '../../data/mockCatalog.js';
import {
  buildInterests,
  getPopular,
  getRecommendations,
  hasInterests,
} from '../../services/recommendations.js';
import VideoCard from './VideoCard.jsx';
import CategoryChips from '../common/CategoryChips.jsx';

/**
 * Лента. Главная секция — рекомендации по интересам
 * (категории/авторы/запросы/музыка из медиатеки, исключая просмотренные).
 * Под ней — память запросов и просмотренные (как вторичные секции).
 */
export default function Feed({ initialCategory = 'all' }) {
  const { t, settings, watchHistory, watchLater, searchLibrary } = useAppContext();
  const { tracks: libraryTracks } = useMedia();
  const [category, setCategory] = useState(initialCategory);

  // Следим за категорией из маршрута (#/feed?cat=movies)
  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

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
      // Интересов ещё нет — показываем популярное (не просмотренное)
      return { section: t('rec.popular'), items: getPopular(pool.filter((v) => !watchHistory.some((h) => h.video.id === v.id))) };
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
