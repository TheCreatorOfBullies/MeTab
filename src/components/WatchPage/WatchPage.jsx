import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bell, Check, Clock, Eye, Music, Plus, X } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { useMedia } from '../../context/MediaContext.jsx';
import { findVideoAnywhere } from '../../services/catalog.js';
import { getRecommendations } from '../../services/recommendations.js';
import { resolvePlayback } from '../../services/search.js';
import { formatViews, timeAgo } from '../../utils/format.js';
import { navigate } from '../../utils/router.js';
import VideoPlayer from '../player/VideoPlayer.jsx';
import ProviderBadge from '../common/ProviderBadge.jsx';
import { getProvider } from '../../services/providers/index.js';

/**
 * Страница просмотра: наш автономный плеер (без рекламы), инфа о ролике,
 * управление лентой / «Смотреть позже» / медиатекой и секция
 * рекомендаций (пока пустая). Поток для реальных хостингов
 * забирается напрямую — через resolvePlayback провайдера.
 */
export default function WatchPage({ videoId }) {
  const {
    t,
    watchHistory,
    addWatchHistory,
    removeWatchHistory,
    isWatched,
    watchLater,
    addWatchLater,
    removeWatchLater,
    isInWatchLater,
    searchLibrary,
  } = useAppContext();
  const { addTrackFromVideo, isInLibrary } = useMedia();

  const video = useMemo(
    () =>
      findVideoAnywhere(videoId, {
        watchHistory,
        watchLater,
        searchLibrary,
      }),
    [videoId, watchHistory, watchLater, searchLibrary],
  );

  const [playback, setPlayback] = useState(null);
  const [playbackState, setPlaybackState] = useState('loading'); // loading | ready | error

  // Запись в историю просмотров сразу при открытии страницы
  useEffect(() => {
    if (!video) return;
    const entry = watchHistory.find((h) => h.video.id === video.id);
    addWatchHistory(video, entry?.progress ?? 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  // Разрешение потока из хостинга (для реальных провайдеров)
  useEffect(() => {
    if (!video) return;
    let cancelled = false;
    setPlaybackState('loading');

    if (video.playback) {
      setPlayback(video.playback);
      setPlaybackState('ready');
      return;
    }

    resolvePlayback(video)
      .then((pb) => {
        if (cancelled) return;
        setPlayback(pb);
        setPlaybackState('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setPlaybackState('error');
      });

    return () => {
      cancelled = true;
    };
  }, [videoId, video]);

  if (!video) {
    return (
      <div className="page">
        <div className="empty">
          <p className="empty__title">{t('watch.notFound')}</p>
          <button type="button" className="btn" onClick={() => navigate('/feed')}>
            {t('watch.back')}
          </button>
        </div>
      </div>
    );
  }

  const provider = getProvider(video.provider);
  const inFeed = isWatched(video.id);
  const inWatchLater = isInWatchLater(video.id);
  const inLibrary = video.category === 'music' && isInLibrary(video.title, video.author);
  const recommendations = getRecommendations(video);

  return (
    <div className="page page--watch">
      <button type="button" className="btn btn--ghost watch__back" onClick={() => navigate('/feed')}>
        <ArrowLeft size={18} /> {t('watch.back')}
      </button>

      <div className="watch__layout">
        <div className="watch__main">
          {playbackState === 'loading' ? (
            <div className="player player--placeholder">
              <div className="player__loading">
                <div className="spinner" />
                <span>{t('search.placeholder')}</span>
              </div>
            </div>
          ) : playbackState === 'error' ? (
            <div className="player player--placeholder">
              <div className="player__error">
                <X size={28} />
                <p>{t('watch.providerError')}</p>
                <p className="player__error-hint">{t('watch.providerErrorHint')}</p>
              </div>
            </div>
          ) : (
            <VideoPlayer key={video.id} video={{ ...video, playback }} onProgress={(progress) => addWatchHistory(video, progress / 100)} />
          )}

          <div className="watch__info">
            <div className="watch__info-top">
              {provider && (
                <span className="watch__provider" style={{ '--badge-accent': provider.accent }}>
                  <ProviderBadge providerId={video.provider} /> {provider.name}
                </span>
              )}
              {video.category && (
                <span className="watch__category">{t(`cat.${video.category}`)}</span>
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
                onClick={() => (inFeed ? removeWatchHistory(video.id) : addWatchHistory(video, 0))}
              >
                {inFeed ? <Check size={16} /> : <Bell size={16} />}
                {inFeed ? t('watch.inFeed') : t('watch.addToFeed')}
              </button>

              <button
                type="button"
                className={`btn ${inWatchLater ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => (inWatchLater ? removeWatchLater(video.id) : addWatchLater(video))}
              >
                <Clock size={16} />
                {inWatchLater ? t('watch.inWatchLater') : t('watch.watchLater')}
              </button>

              {video.category === 'music' && (
                <button
                  type="button"
                  className={`btn ${inLibrary ? 'btn--primary' : 'btn--ghost'}`}
                  onClick={() => {
                    if (!inLibrary) addTrackFromVideo(video, playback || video.playback);
                  }}
                >
                  {inLibrary ? <Check size={16} /> : <Plus size={16} />}
                  {inLibrary ? t('watch.inMedia') : t('watch.addToMedia')}
                </button>
              )}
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
            <Music size={16} /> {t('watch.recommendations')}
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
