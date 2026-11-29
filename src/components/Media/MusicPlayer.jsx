import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Disc3,
  ListMusic,
  Pause,
  Play,
  Plus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { useMedia } from '../../context/MediaContext.jsx';
import { resolvePlayback } from '../../services/search.js';
import { formatDuration } from '../../utils/format.js';
import TrackRow from './TrackRow.jsx';
import '../../styles/media.css';

/**
 * «Плеер»: медиатека + альбомы + музыка в стиле Apple Music,
 * в нашей тёмной теме. Поддерживает импорт своих mp3/mp4, альбомы,
 * очередь воспроизведения и now-playing-бар.
 */
export default function MusicPlayer({ initialView = 'library' }) {
  const { t } = useAppContext();
  const {
    tracks,
    albums,
    albumsWithCover,
    albumMap,
    importFiles,
    removeTrack,
    createAlbum,
    renameAlbum,
    deleteAlbum,
    assignTrack,
    getTrackUrl,
  } = useMedia();

  const [view, setView] = useState(initialView); // library | albums | album
  const [albumId, setAlbumId] = useState(null);

  // ——— Queue и воспроизведение ———
  const audioRef = useRef(null);
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  // Звук заблокирован системой (iOS Screen Time) — плеер запущен без звука
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [loadError, setLoadError] = useState(null);

  // ——— Альбомы: создание/редактирование ———
  const [newAlbumName, setNewAlbumName] = useState('');
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const fileInputRef = useRef(null);

  const albumTracks = useMemo(
    () => (albumId ? tracks.filter((tr) => tr.albumId === albumId) : []),
    [albumId, tracks],
  );

  const libraryWithoutAlbum = useMemo(
    () => tracks.filter((tr) => tr.albumId !== albumId),
    [tracks, albumId],
  );

  // ——— Загружаем трек в плеер ———
  const loadTrack = useCallback(
    async (track) => {
      try {
        setLoadError(null);
        let url = await Promise.resolve(getTrackUrl(track));

        // Трек из хостинга без разрешённого потока — подхватываем
        if (!url && track.source === 'hosting' && track.videoId && track.providerId) {
          const playback = await resolvePlayback({ id: track.videoId, provider: track.providerId });
          url = playback?.url || null;
        }

        if (!url) {
          setLoadError(t('watch.providerError'));
          setIsPlaying(false);
          return;
        }

        const audio = audioRef.current;
        audio.src = url;
        audio.load();
        // iOS Screen Time блокирует воспроизведение со звуком —
        // при блоке запускаем беззвучно и показываем кнопку включения
        audio.play()
          .then(() => {
            setIsPlaying(true);
            setSoundBlocked(false);
          })
          .catch(() => {
            audio.muted = true;
            setSoundBlocked(true);
            audio
              .play()
              .then(() => setIsPlaying(true))
              .catch(() => setIsPlaying(false));
          });
      } catch (err) {
        setLoadError(err.message || t('watch.providerError'));
        setIsPlaying(false);
      }
    },
    [getTrackUrl, t],
  );

  const playQueue = useCallback(
    (trackList, startIndex = 0) => {
      if (!trackList.length) return;
      const idx = Math.max(0, Math.min(startIndex, trackList.length - 1));
      setQueue(trackList);
      setQueueIndex(idx);
      loadTrack(trackList[idx]);
    },
    [loadTrack],
  );

  const currentTrack = queueIndex >= 0 ? queue[queueIndex] : null;

  // ——— События audio ———
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onDur = () => setDuration(audio.duration || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onError = () => setIsPlaying(false);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('durationchange', onDur);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('durationchange', onDur);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) audio.play().then(() => setIsPlaying(true)).catch(() => {});
    else audio.pause();
  }, [currentTrack]);

  const next = useCallback(() => {
    if (!queue.length) return;
    const idx = (queueIndex + 1) % queue.length;
    setQueueIndex(idx);
    loadTrack(queue[idx]);
  }, [queue, queueIndex, loadTrack]);

  const prev = useCallback(() => {
    if (!queue.length) return;
    const idx = (queueIndex - 1 + queue.length) % queue.length;
    setQueueIndex(idx);
    loadTrack(queue[idx]);
  }, [queue, queueIndex, loadTrack]);

  const seekToRatio = useCallback((ratio) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    audio.currentTime = ratio * duration;
  }, [duration]);

  // ——— Импорт ———
  const onFilesPicked = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length) await importFiles(files);
    e.target.value = '';
  };

  // ——— Album helpers ———
  const albumNameOf = (track) => (track.albumId ? albumMap.get(track.albumId)?.name || '' : '');

  return (
    <div className="music">
      <audio ref={audioRef} preload="metadata" />

      <aside className="music__nav">
        <div className="music__logo">
          <Disc3 size={22} className="music__logo-icon" />
          <span>{t('nav.player')}</span>
        </div>
        <nav className="music__menu">
          <button
            type="button"
            className={`music__menu-item ${view === 'library' ? 'music__menu-item--active' : ''}`}
            onClick={() => {
              setView('library');
              setAlbumId(null);
            }}
          >
            <ListMusic size={18} /> {t('media.library')}
          </button>
          <button
            type="button"
            className={`music__menu-item ${view === 'albums' || view === 'album' ? 'music__menu-item--active' : ''}`}
            onClick={() => {
              setView('albums');
              setAlbumId(null);
            }}
          >
            <Disc3 size={18} /> {t('media.albums')}
          </button>
        </nav>
      </aside>

      <main className="music__main">
        {view === 'library' && (
          <div className="music__page">
            <h1 className="page__title">
              <ListMusic size={20} className="page__title-icon" /> {t('media.library')}
            </h1>

            <div className="music__toolbar">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Plus size={16} /> {t('media.import')}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="audio/*,video/*"
                onChange={onFilesPicked}
                hidden
              />
              <span className="music__toolbar-hint">{t('media.importHint')}</span>
            </div>

            {tracks.length === 0 ? (
              <div className="empty">
                <ListMusic size={40} />
                <p className="empty__title">{t('media.emptyLibrary')}</p>
                <p className="empty__hint">{t('media.emptyLibraryHint')}</p>
              </div>
            ) : (
              <div className="track-list">
                {tracks.map((track, i) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={i}
                    albumName={albumNameOf(track)}
                    onPlay={(tr) => playQueue(tracks, i)}
                    onRemove={(tr) => {
                      removeTrack(tr.id);
                      // если удалённый трек был текущим — сбрасываем плеер
                      if (currentTrack?.id === tr.id) {
                        audioRef.current?.pause();
                        setQueue([]);
                        setQueueIndex(-1);
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'albums' && (
          <div className="music__page">
            <h1 className="page__title">
              <Disc3 size={20} className="page__title-icon" /> {t('media.albums')}
            </h1>

            <div className="music__toolbar">
              <form
                className="music__album-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newAlbumName.trim()) {
                    createAlbum(newAlbumName);
                    setNewAlbumName('');
                  }
                }}
              >
                <input
                  className="music__input"
                  value={newAlbumName}
                  onChange={(e) => setNewAlbumName(e.target.value)}
                  placeholder={t('media.albumName')}
                  maxLength={60}
                />
                <button type="submit" className="btn btn--primary">
                  <Plus size={16} /> {t('media.createAlbum')}
                </button>
              </form>
            </div>

            {albumsWithCover.length === 0 ? (
              <div className="empty">
                <Disc3 size={40} />
                <p className="empty__title">{t('media.emptyAlbums')}</p>
              </div>
            ) : (
              <div className="album-grid">
                {albumsWithCover.map((album) => (
                  <div
                    key={album.id}
                    className="album-card"
                    onClick={() => {
                      setAlbumId(album.id);
                      setView('album');
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="album-card__cover">
                      {album.cover ? (
                        <img src={album.cover} alt={album.name} loading="lazy" />
                      ) : (
                        <div className="album-card__cover-placeholder">
                          <Disc3 size={28} />
                        </div>
                      )}
                    </div>
                    <div className="album-card__body">
                      {renamingId === album.id ? (
                        <input
                          className="music__input music__input--inline"
                          value={renameValue}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => setRenameValue(e.target.value)}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              renameAlbum(album.id, renameValue);
                              setRenamingId(null);
                            }
                          }}
                        />
                      ) : (
                        <span className="album-card__name">{album.name}</span>
                      )}
                      <span className="album-card__meta">
                        {album.trackCount} {t('media.tracks')}
                      </span>
                    </div>
                    <div className="album-card__tools">
                      <button
                        type="button"
                        className="album-card__tool"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRenamingId(album.id);
                          setRenameValue(album.name);
                        }}
                        title={t('media.renameAlbum')}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        className="album-card__tool album-card__tool--danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteAlbum(album.id);
                        }}
                        title={t('media.deleteAlbum')}
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {view === 'album' && albumId && (
          <div className="music__page">
            <button type="button" className="btn btn--ghost music__back" onClick={() => setView('albums')}>
              <ChevronLeft size={18} /> {t('media.albums')}
            </button>

            <div className="album-detail">
              <div className="album-detail__cover">
                {albumTracks[0]?.thumbnail ? (
                  <img src={albumTracks[0].thumbnail} alt={albumMap.get(albumId)?.name} />
                ) : (
                  <div className="album-card__cover-placeholder">
                    <Disc3 size={40} />
                  </div>
                )}
              </div>
              <div className="album-detail__info">
                <span className="album-detail__label">{t('media.albums')}</span>
                <h1 className="album-detail__title">{albumMap.get(albumId)?.name || ''}</h1>
                <p className="album-detail__meta">
                  {albumTracks.length} {t('media.tracks')}
                </p>
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={!albumTracks.length}
                  onClick={() => playQueue(albumTracks, 0)}
                >
                  <Play size={16} fill="currentColor" /> {t('media.listen')}
                </button>
              </div>
            </div>

            {albumTracks.length === 0 ? (
              <div className="empty">
                <p className="empty__title">{t('media.noTracks')}</p>
              </div>
            ) : (
              <div className="track-list">
                {albumTracks.map((track, i) => (
                  <TrackRow
                    key={track.id}
                    track={track}
                    index={i}
                    onPlay={(tr) => playQueue(albumTracks, i)}
                    onRemove={(tr) => {
                      removeTrack(tr.id);
                      if (currentTrack?.id === tr.id) {
                        audioRef.current?.pause();
                        setQueue([]);
                        setQueueIndex(-1);
                      }
                    }}
                  />
                ))}
              </div>
            )}

            <div className="assign-panel">
              <select
                className="music__select"
                value={''}
                onChange={(e) => {
                  const target = libraryWithoutAlbum[Number(e.target.value)];
                  if (target) assignTrack(target.id, albumId);
                }}
                disabled={!libraryWithoutAlbum.length}
              >
                <option value="">— {t('media.library')} —</option>
                {libraryWithoutAlbum.map((tr, i) => (
                  <option key={tr.id} value={i}>
                    {tr.title} — {tr.artist}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </main>

      {/* Now playing bar */}
      <footer className="nowplaying">
        {!currentTrack ? (
          <div className="nowplaying__empty">
            <ListMusic size={18} />
            <span>{t('media.nowPlaying')}</span>
          </div>
        ) : (
          <>
            <div className="nowplaying__track">
              {currentTrack.thumbnail ? (
                <img src={currentTrack.thumbnail} alt={currentTrack.title} className="nowplaying__art" />
              ) : (
                <div className="nowplaying__art nowplaying__art--placeholder">
                  {currentTrack.title.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="nowplaying__info">
                <div className="nowplaying__title">{currentTrack.title}</div>
                <div className="nowplaying__artist">{currentTrack.artist}</div>
              </div>
            </div>

            <div className="nowplaying__center">
              <div className="nowplaying__controls">
                <button type="button" className="nowplaying__btn" onClick={prev} aria-label="Назад">
                  ⏮
                </button>
                <button
                  type="button"
                  className="nowplaying__btn nowplaying__btn--play"
                  onClick={togglePlay}
                  aria-label={isPlaying ? t('player.pause') : t('player.play')}
                >
                  {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                </button>
                <button type="button" className="nowplaying__btn" onClick={next} aria-label="Вперёд">
                  ⏭
                </button>
              </div>
              <div className="nowplaying__progress" onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                seekToRatio((e.clientX - rect.left) / rect.width);
              }}>
                <span
                  className="nowplaying__progress-played"
                  style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
                />
              </div>
              <span className="nowplaying__time">
                {formatDuration(currentTime)} / {formatDuration(duration)}
              </span>
            </div>

            <div className="nowplaying__right">
              <button
                type="button"
                className="nowplaying__btn"
                onClick={() => {
                  const audio = audioRef.current;
                  audio.muted = !audio.muted;
                  setMuted(audio.muted);
                }}
                aria-label={muted ? t('player.unmute') : t('player.mute')}
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                className="nowplaying__volume"
                min="0"
                max="1"
                step="0.05"
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  audioRef.current.volume = v;
                  if (v > 0) audioRef.current.muted = false;
                  setVolume(v);
                  setMuted(audioRef.current.muted);
                }}
                aria-label="Громкость"
              />
            </div>
          </>
        )}

        {loadError && (
          <div className="nowplaying__error">
            {loadError}
          </div>
        )}

        {soundBlocked && (
          <button
            type="button"
            className="nowplaying__sound"
            onClick={() => {
              const audio = audioRef.current;
              audio.muted = false;
              if (audio.volume === 0) audio.volume = 0.8;
              setSoundBlocked(false);
              audio.play().then(() => setIsPlaying(true)).catch(() => {});
            }}
          >
            🔇 {t('player.soundBlocked')}
          </button>
        )}
      </footer>
    </div>
  );
}
