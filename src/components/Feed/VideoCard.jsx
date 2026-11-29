import { Clock, Plus } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { useMedia } from '../../context/MediaContext.jsx';
import { getProvider } from '../../services/providers/index.js';
import { formatDuration, formatViews, timeAgo } from '../../utils/format.js';
import { navigate } from '../../utils/router.js';
import ProviderBadge from '../common/ProviderBadge.jsx';
import Thumb, { thumbnailUrl } from '../common/Thumb.jsx';

/**
 * Карточка ролика в ленте/поиске — в стиле YouTube:
 * превью, длительность, нашивка хостинга, название, автор, статистика.
 * У музыкальных роликов — кнопка «+» в медиатеку.
 */
export default function VideoCard({ video }) {
  const { t, watchHistory, isInWatchLater, addWatchLater, removeWatchLater } = useAppContext();
  const { addTrackFromVideo, isInLibrary } = useMedia();
  const provider = getProvider(video.provider);
  const watchedEntry = watchHistory.find((h) => h.video.id === video.id);
  const watched = Boolean(watchedEntry);
  const inWatchLater = isInWatchLater(video.id);
  const inLibrary = isInLibrary(video.title, video.author);

  const openWatch = () => navigate('/watch', { v: video.id });

  const addToMedia = (e) => {
    e.stopPropagation();
    if (!inLibrary) addTrackFromVideo(video, video.playback);
  };

  const toggleWatchLater = (e) => {
    e.stopPropagation();
    if (inWatchLater) removeWatchLater(video.id);
    else addWatchLater(video);
  };

  return (
    <article
      className="card"
      onClick={openWatch}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openWatch();
        }
      }}
    >
      <div className="card__thumb">
        <Thumb
          title={video.title}
          src={video.thumbnail || thumbnailUrl(video.id)}
          alt={video.title}
          className="card__img"
        />
        <span className="card__duration">{formatDuration(video.duration)}</span>
        {provider && <ProviderBadge providerId={video.provider} />}
        {watched && (
          <span className="card__watched" title="Просмотрено">
            <Clock size={12} />
          </span>
        )}

        {video.category === 'music' && (
          <button
            type="button"
            className={`card__add ${inLibrary ? 'card__add--done' : ''}`}
            onClick={addToMedia}
            aria-label={inLibrary ? t('watch.inMedia') : t('watch.addToMedia')}
            title={inLibrary ? t('watch.inMedia') : t('watch.addToMedia')}
          >
            {inLibrary ? '✓' : <Plus size={16} />}
          </button>
        )}
      </div>

      <div className="card__body">
        <h3 className="card__title" title={video.title}>{video.title}</h3>
        <div className="card__meta">
          <span className="card__author">{video.author}</span>
          {video.category && (
            <span className="card__category">{t(`cat.${video.category}`)}</span>
          )}
        </div>
        <div className="card__stats">
          <span>
            {formatViews(video.views)} {t('watch.views')}
          </span>
          <span>•</span>
          <span>{timeAgo(video.daysAgo, t)}</span>
          {inWatchLater && (
            <button
              type="button"
              className="card__unwatch"
              onClick={toggleWatchLater}
              title={t('watch.inWatchLater')}
            >
              {t('watch.inWatchLater')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
