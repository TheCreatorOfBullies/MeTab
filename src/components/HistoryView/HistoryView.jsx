import { Clock, Trash2 } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { formatProgress, formatViews, timeAgo } from '../../utils/format.js';
import { navigate } from '../../utils/router.js';
import ProviderBadge from '../common/ProviderBadge.jsx';
import { thumbnailUrl } from '../common/Thumb.jsx';

/**
 * История просмотров: список с прогрессом, удаление по пункту и очистка всего.
 */
export default function HistoryView() {
  const { t, watchHistory, removeWatchHistory, clearWatchHistory } = useAppContext();

  return (
    <div className="page">
      <div className="history__head">
        <h1 className="page__title">
          <Clock size={20} className="page__title-icon" /> {t('history.title')}
        </h1>
        {watchHistory.length > 0 && (
          <button type="button" className="btn btn--danger" onClick={clearWatchHistory}>
            <Trash2 size={16} /> {t('history.clearAll')}
          </button>
        )}
      </div>

      {watchHistory.length === 0 ? (
        <div className="empty">
          <Clock size={40} />
          <p className="empty__title">{t('history.empty')}</p>
          <p className="empty__hint">{t('history.emptyHint')}</p>
        </div>
      ) : (
        <ul className="history__list">
          {watchHistory.map((entry) => {
            const v = entry.video;
            return (
              <li key={v.id} className="history__row">
                <div
                  className="history__thumb"
                  onClick={() => navigate('/watch', { v: v.id })}
                  role="button"
                  tabIndex={0}
                >
                  <img src={thumbnailUrl(v.id)} alt={v.title} loading="lazy" />
                  <span className="history__progress">
                    {t('history.progress')}: {formatProgress(entry.progress)}
                  </span>
                </div>

                <div className="history__body" onClick={() => navigate('/watch', { v: v.id })} role="button" tabIndex={0}>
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
                  onClick={() => removeWatchHistory(v.id)}
                  aria-label={t('history.remove')}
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
