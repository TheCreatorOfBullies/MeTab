import { useEffect, useMemo } from 'react';
import { ArrowLeft, Bell, Check, Eye, Users } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { findVideoById } from '../../data/mockCatalog.js';
import { getRecommendations } from '../../services/recommendations.js';
import { formatViews, timeAgo } from '../../utils/format.js';
import { navigate } from '../../utils/router.js';
import VideoPlayer from '../player/VideoPlayer.jsx';
import ProviderBadge from '../common/ProviderBadge.jsx';
import { getProvider } from '../../services/providers/index.js';

/**
 * Страница просмотра: наш автономный плеер (без рекламы), инфа о ролике,
 * управление лентой и секция рекомендаций (пока пустая).
 */
export default function WatchPage({ videoId }) {
  const { t, watchHistory, addWatchHistory, removeWatchHistory, isWatched } = useAppContext();

  const video = useMemo(() => findVideoById(videoId), [videoId]);

  // Запись в историю просмотров сразу при открытии страницы
  useEffect(() => {
    if (!video) return;
    const entry = watchHistory.find((h) => h.video.id === video.id);
    addWatchHistory(video, entry?.progress ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  if (!video) {
    return (
      <div className="page">
        <div className="empty">
          <p className="empty__title">Видео не найдено</p>
          <button type="button" className="btn" onClick={() => navigate('/feed')}>
            {t('watch.back')}
          </button>
        </div>
      </div>
    );
  }

  const provider = getProvider(video.provider);
  const inFeed = isWatched(video.id);
  const recommendations = getRecommendations(video);

  return (
    <div className="page page--watch">
      <button type="button" className="btn btn--ghost watch__back" onClick={() => navigate('/feed')}>
        <ArrowLeft size={18} /> {t('watch.back')}
      </button>

      <div className="watch__layout">
        <div className="watch__main">
          <VideoPlayer
            key={video.id}
            video={video}
            onProgress={(progress) => addWatchHistory(video, progress / 100)}
          />

          <div className="watch__info">
            <div className="watch__info-top">
              {provider && (
                <span className="watch__provider" style={{ '--badge-accent': provider.accent }}>
                  <ProviderBadge providerId={video.provider} /> {provider.name}
                </span>
              )}
            </div>
            <h1 className="watch__title">{video.title}</h1>

            <div className="watch__stats">
              <span>
                <Eye size={15} /> {formatViews(video.views)} {t('watch.views')}
              </span>
              <span>•</span>
              <span>{timeAgo(video.daysAgo, t)}</span>
            </div>

            <div className="watch__actions">
              <button
                type="button"
                className={`btn ${inFeed ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() =>
                  inFeed ? removeWatchHistory(video.id) : addWatchHistory(video, 0)
                }
              >
                {inFeed ? (
                  <>
                    <Check size={16} /> {t('watch.inFeed')}
                  </>
                ) : (
                  <>
                    <Bell size={16} /> {t('watch.addToFeed')}
                  </>
                )}
              </button>
            </div>

            <div className="watch__author">
              <div className="watch__avatar" style={{ '--badge-accent': provider?.accent }}>
                {video.author.slice(0, 1).toUpperCase()}
              </div>
              <span>{video.author}</span>
            </div>
          </div>
        </div>

        {/* Секция рекомендаций — структура заготовлена, контент пока пуст */}
        <aside className="watch__related">
          <h2 className="watch__related-title">
            <Users size={16} /> {t('watch.recommendations')}
          </h2>
          {recommendations.length > 0 ? (
            <div className="grid grid--single">
              {recommendations.map((r) => (
                <div key={r.id} className="card">
                  <div className="card__thumb">
                    <div className="skeleton card__img" />
                  </div>
                  <div className="card__body">
                    <h3 className="card__title">{r.title}</h3>
                    <div className="card__meta">
                      <span className="card__author">{r.author}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="watch__related-empty">
              <p className="empty__title">{t('watch.recommendationsEmpty')}</p>
              <p className="empty__hint">{t('watch.recommendationsHint')}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
