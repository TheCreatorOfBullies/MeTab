import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize,
  Minimize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import Hls from 'hls.js';
import { useAppContext } from '../../context/AppContext.jsx';
import { formatDuration } from '../../utils/format.js';

/**
 * Автономный плеер без рекламы.
 *
 * Поддерживает три типа источника из `video.playback`:
 *  - mp4   — прямой файл в <video>
 *  - hls   — поток m3u8 через hls.js (с откатом на native HLS для Safari)
 *  - proxy — поток, прогоняемый через наш серверный прокси /api/stream
 *            (нужен, когда хостинг отдаёт видео с CORS-ограничениями)
 */

const CONTROLS_HIDE_MS = 3000;

export default function VideoPlayer({ video, onProgress }) {
  const { t } = useAppContext();
  const containerRef = useRef(null);
  const videoRef = useRef(null);

  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  // iOS Screen Time / автозвук: если play() с звуком заблокирован,
  // запускаем беззвучно и показываем кнопку включения звука
  const [soundBlocked, setSoundBlocked] = useState(false);

  // Сброс состояния плеера при смене ролика
  useEffect(() => {
    setPlaying(false);
    setCurrent(0);
    setDuration(0);
    setBuffered(0);
  }, [video?.id]);

  // ——— Загрузка источника ———
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !video?.playback) return;

    const { type, url } = video.playback;
    const src = type === 'proxy' ? `/api/stream?url=${encodeURIComponent(url)}` : url;

    if (type === 'hls') {
      if (Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true });
        hls.loadSource(src);
        hls.attachMedia(el);
        const onError = () => setPlaying(false);
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (data.fatal) onError();
        });
        return () => hls.destroy();
      }
      // Safari умеет HLS сам
      if (el.canPlayType('application/vnd.apple.mpegurl')) {
        el.src = src;
        return;
      }
    }

    el.src = src;
    el.load();
  }, [video?.playback]);

  // ——— События видеоплеера ———
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onDuration = () => setDuration(el.duration || 0);
    const onTimeUpdate = () => {
      setCurrent(el.currentTime || 0);
      try {
        if (el.buffered.length) setBuffered(el.buffered.end(el.buffered.length - 1));
      } catch {
        /* ignore */
      }
      // Сохраняем прогресс раз в ~5 секунд
      if (onProgress && el.duration && Math.floor(el.currentTime / 5) % 2 === 0) {
        onProgress((el.currentTime / el.duration) * 100);
      }
    };
    const onVolume = () => {
      setVolume(el.volume);
      setMuted(el.muted);
    };

    el.addEventListener('play', onPlay);
    el.addEventListener('pause', onPause);
    el.addEventListener('durationchange', onDuration);
    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('volumechange', onVolume);
    return () => {
      el.removeEventListener('play', onPlay);
      el.removeEventListener('pause', onPause);
      el.removeEventListener('durationchange', onDuration);
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('volumechange', onVolume);
    };
  }, [onProgress]);

  // ——— Управление ———
  const togglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (!el.paused) {
      el.pause();
      return;
    }
    const attemptPlay = () =>
      el
        .play()
        .then(() => {
          setPlaying(true);
        })
        .catch(() => {
          // Звук заблокирован (iOS Screen Time, автозвук) — включаем без звука
          el.muted = true;
          setSoundBlocked(true);
          el.play()
            .then(() => setPlaying(true))
            .catch(() => setPlaying(false));
        });
    attemptPlay();
  }, []);

  const enableSound = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = false;
    if (el.volume === 0) el.volume = 0.8;
    setSoundBlocked(false);
    el.play().then(() => setPlaying(true)).catch(() => {});
  }, []);

  const toggleMute = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    if (!el.muted && el.volume === 0) el.volume = 0.5;
  }, []);

  const changeVolume = useCallback((value) => {
    const el = videoRef.current;
    if (!el) return;
    el.volume = value;
    if (value > 0) el.muted = false;
  }, []);

  const seekToRatio = useCallback((ratio) => {
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration) || !el.duration) return;
    el.currentTime = Math.max(0, Math.min(el.duration, ratio * el.duration));
  }, []);

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      container.requestFullscreen().catch(() => {});
    }
  }, []);

  // Следим за состоянием полноэкранного режима
  useEffect(() => {
    const onFsChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // ——— Показ контролов: скрываем через паузу таймера на движении ———
  const resetControlsTimer = useCallback(() => {
    setShowControls(true);
    window.clearTimeout(resetControlsTimer._timer);
    resetControlsTimer._timer = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setShowControls(false);
    }, CONTROLS_HIDE_MS);
  }, []);

  useEffect(() => {
    resetControlsTimer();
    return () => window.clearTimeout(resetControlsTimer._timer);
  }, [playing, resetControlsTimer]);

  // ——— Горячие клавиши ———
  useEffect(() => {
    const onKey = (e) => {
      if (!containerRef.current?.matches(':hover') && e.target !== document.body) return;
      switch (e.key) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowLeft':
          seekToRatio((videoRef.current.currentTime - 5) / (duration || 1));
          break;
        case 'ArrowRight':
          seekToRatio((videoRef.current.currentTime + 5) / (duration || 1));
          break;
        case 'ArrowUp':
          e.preventDefault();
          changeVolume(Math.min(1, volume + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          changeVolume(Math.max(0, volume - 0.1));
          break;
        case 'f':
          toggleFullscreen();
          break;
        case 'm':
          toggleMute();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [duration, volume, togglePlay, seekToRatio, changeVolume, toggleFullscreen, toggleMute]);

  const progressPct = duration ? (current / duration) * 100 : 0;
  const bufferedPct = duration ? (buffered / duration) * 100 : 0;

  return (
    <div
      className={`player ${showControls || !playing ? 'player--show-controls' : ''}`}
      ref={containerRef}
      onMouseMove={resetControlsTimer}
      onClick={togglePlay}
    >
      <video
        ref={videoRef}
        className="player__video"
        poster={undefined}
        playsInline
        preload="metadata"
      />

      {/* Центральная кнопка плеера */}
      {!playing && (
        <button
          type="button"
          className="player__center-btn"
          onClick={(e) => {
            e.stopPropagation();
            togglePlay();
          }}
          aria-label="Воспроизвести"
        >
          <Play size={28} fill="currentColor" />
        </button>
      )}

      {/* Звук заблокирован системой — кнопка включения */}
      {soundBlocked && (
        <button
          type="button"
          className="player__sound-badge"
          onClick={(e) => {
            e.stopPropagation();
            enableSound();
          }}
        >
          🔇 {t('player.soundBlocked')}
        </button>
      )}

      {/* Управляющая панель */}
      <div className="player__controls" onClick={(e) => e.stopPropagation()}>
        <div
          className="player__progress"
          onPointerDown={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            seekToRatio((e.clientX - rect.left) / rect.width);
          }}
          onPointerMove={(e) => {
            if (e.buttons !== 1) return;
            const rect = e.currentTarget.getBoundingClientRect();
            seekToRatio((e.clientX - rect.left) / rect.width);
          }}
        >
          <div className="player__progress-buffered" style={{ width: `${bufferedPct}%` }} />
          <div className="player__progress-played" style={{ width: `${progressPct}%` }} />
          <div className="player__progress-thumb" style={{ left: `${progressPct}%` }} />
        </div>

        <div className="player__buttons">
          <button
            type="button"
            className="player__btn"
            onClick={togglePlay}
            aria-label={playing ? 'Пауза' : 'Воспроизвести'}
          >
            {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
          </button>

          <button
            type="button"
            className="player__btn"
            onClick={toggleMute}
            aria-label={muted ? 'Включить звук' : 'Без звука'}
          >
            {muted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>

          <input
            type="range"
            className="player__volume"
            min="0"
            max="1"
            step="0.05"
            value={muted ? 0 : volume}
            onChange={(e) => changeVolume(Number(e.target.value))}
            aria-label="Громкость"
          />

          <span className="player__time">
            {formatDuration(current)} / {formatDuration(duration)}
          </span>

          <button
            type="button"
            className="player__btn player__btn--right"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? 'Выйти из полноэкранного режима' : 'Полный экран'}
          >
            {fullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
          </button>
        </div>
      </div>
    </div>
  );
}
