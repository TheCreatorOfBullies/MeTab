import { Clock, Trash2 } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { formatDuration, formatViews, timeAgo } from '../../utils/format.js';
import { navigate } from '../../utils/router.js';
import ProviderBadge from '../common/ProviderBadge.jsx';
import { thumbnailUrl } from '../common/Thumb.jsx';

/**
 * Список «Смотреть позже»: сохранённые ролики с удалением по пункту
 * и очисткой списка.
 */
export default function WatchLaterView() {
  const { t, watchLater, removeWatchLater, clearWatchLater } = useAppContext();

  return (
    <div className="page">
      <div className="history__head">
        <h1 className="page__title">
          <Clock size={20} className="page__title-icon" /> {t('watchlater.title')}
        </h1>
        {watchLater.length > 0 && (
          <button type="button" className="btn btn--danger" onClick={clearWatchLater}>
            <Trash2 size={16} /> {t('watchlater.clearAll')}
          </button>
        )}
      </div>

      {watchLater.length === 0 ? (
        <div className="empty">
          <Clock size={40} />
          <p className="empty__title">{t('watchlater.empty')}</p>
          <p className="empty__hint">{t('watchlater.emptyHint')}</p>
        </div>
      ) : (
        <ul className="history__list">
          {watchLater.map((entry) => {
            const v = entry.video;
            return (
              <li key={v.id} className="history__row">
                <div
                  className="history__thumb"
                  onClick={() => navigate('/watch', { v: v.id })}
                  role="button"
                  tabIndex={0}
                >
                  <img src={v.thumbnail || thumbnailUrl(v.id)} alt={v.title} loading="lazy" />
                  <span className="history__progress">{formatDuration(v.duration)}</span>
                </div>

                <div
                  className="history__body"
                  onClick={() => navigate('/watch', { v: v.id })}
                  role="button"
                  tabIndex={0}
                >
                  <h2 className="history__title">{v.title}</h2>
                  <div className="history__meta">
                    <ProviderBadge providerId={v.provider} />
                    <span>{v.author}</span>
                    <span>•</span>
                    <span>{formatViews(v.views)} {t('watch.views')}</span>
                    <span>•</span>
                    <span>{timeAgo(v.daysAgo, t)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="history__remove"
                  onClick={() => removeWatchLater(v.id)}
                  aria-label={t('watchlater.title')}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
