import { Trash2 } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { formatDuration } from '../../utils/format.js';
import Thumb from '../common/Thumb.jsx';

/**
 * Строка трека: обложка/заглавие, исполнитель, альбом, длительность,
 * удаление из медиатеки.
 */
export default function TrackRow({ track, albumName, index, onPlay, onRemove }) {
  const { t } = useAppContext();

  return (
    <div
      className="track"
      onClick={() => onPlay(track)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onPlay(track);
      }}
    >
      <div className="track__art">
        {track.thumbnail ? (
          <Thumb title={track.title} src={track.thumbnail} alt={track.title} className="track__img" />
        ) : (
          <div className="track__art-placeholder">{track.title.slice(0, 1).toUpperCase()}</div>
        )}
      </div>

      <div className="track__main">
        <div className="track__title-row">
          <span className="track__title">{track.title}</span>
        </div>
        <div className="track__sub">
          <span>{track.artist}</span>
          {albumName && (
            <>
              <span>•</span>
              <span>{albumName}</span>
            </>
          )}
        </div>
      </div>

      <span className="track__duration">{formatDuration(track.duration)}</span>

      <button
        type="button"
        className="track__remove"
        onClick={(e) => {
          e.stopPropagation();
          onRemove?.(track);
        }}
        aria-label={t('media.removeTrack')}
        title={t('media.removeTrack')}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
