import { useMemo } from 'react';
import { Film, Tv } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import VideoCard from './VideoCard.jsx';

/**
 * Лента: формируется из истории просмотров, если в настройках включён
 * тумблер «Формировать ленту». Иначе — пустое состояние.
 */
export default function Feed() {
  const { t, settings, watchHistory } = useAppContext();

  const videos = useMemo(
    () => (settings.formFeed ? watchHistory.map((h) => h.video) : []),
    [settings.formFeed, watchHistory],
  );

  return (
    <div className="page">
      <h1 className="page__title">
        <Tv size={20} className="page__title-icon" /> {t('feed.title')}
      </h1>

      {videos.length > 0 ? (
        <div className="grid">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <Film size={40} />
          <p className="empty__title">{t('feed.empty')}</p>
          <p className="empty__hint">{t('feed.emptyHint')}</p>
        </div>
      )}
    </div>
  );
}
