import { Clock } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { getProvider } from '../../services/providers/index.js';
import { formatDuration, formatViews, timeAgo } from '../../utils/format.js';
import { navigate } from '../../utils/router.js';
import ProviderBadge from '../common/ProviderBadge.jsx';
import Thumb, { thumbnailUrl } from '../common/Thumb.jsx';

/**
 * Карточка ролика в ленте/поиске — в стиле YouTube:
 * превью, длительность, нашивка хостинга, название, автор, статистика.
 */
export default function VideoCard({ video }) {
  const { t, isWatched, watchHistory } = useAppContext();
  const provider = getProvider(video.provider);
  const watchedEntry = watchHistory.find((h) => h.video.id === video.id);
  const watched = Boolean(watchedEntry);

  const openWatch = () => navigate('/watch', { v: video.id });

  return (
    <article className="card" onClick={openWatch} role="button" tabIndex={0}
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
          src={thumbnailUrl(video.id)}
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
      </div>

      <div className="card__body">
        <h3 className="card__title" title={video.title}>{video.title}</h3>
        <div className="card__meta">
          <span className="card__author">{video.author}</span>
        </div>
        <div className="card__stats">
          <span>
            {formatViews(video.views)} {t('watch.views')}
          </span>
          <span>•</span>
          <span>{timeAgo(video.daysAgo, t)}</span>
        </div>
      </div>
    </article>
  );
}
