import { useState } from 'react';
import { Clock, Settings as SettingsIcon, Trash2, User } from 'lucide-react';
import { useAppContext, useAvatarUrl } from '../../context/AppContext.jsx';
import { formatProgress, formatViews, timeAgo } from '../../utils/format.js';
import { navigate } from '../../utils/router.js';
import Avatar from '../common/Avatar.jsx';
import ProviderBadge from '../common/ProviderBadge.jsx';
import { thumbnailUrl } from '../common/Thumb.jsx';
import SettingsModal from './SettingsModal.jsx';

/**
 * Профиль: аватар + ник сверху (клик по аватару — окно настроек),
 * разделы «Смотреть позже» и «История просмотров» (skill-бары
 * слева направо по прогрессу).
 */
export default function Profile() {
  const {
    t,
    settings,
    watchLater,
    watchHistory,
    removeWatchLater,
    removeWatchHistory,
    clearWatchLater,
  } = useAppContext();
  const avatarUrl = useAvatarUrl();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const nickname = settings.nickname?.trim() || t('nav.profile');

  return (
    <div className="page profile">
      <header className="profile__header">
        <button
          type="button"
          className="profile__avatar-btn"
          onClick={() => setSettingsOpen(true)}
          aria-label={t('profile.settings')}
        >
          <Avatar url={avatarUrl} color={settings.avatarColor} name={nickname} size={64} />
        </button>
        <div className="profile__id">
          <h1 className="profile__name">{nickname}</h1>
          <button
            type="button"
            className="profile__settings-link"
            onClick={() => setSettingsOpen(true)}
          >
            <SettingsIcon size={15} /> {t('profile.settings')}
          </button>
        </div>
      </header>

      <section className="profile__section">
        <h2 className="profile__section-title">
          <Clock size={18} /> {t('profile.watchLater')}
        </h2>

        {watchLater.length === 0 ? (
          <div className="empty empty--compact">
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
                    </div>
                  </div>
                  <button
                    type="button"
                    className="history__remove"
                    onClick={() => removeWatchLater(v.id)}
                    aria-label={t('history.remove')}
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {watchLater.length > 0 && (
          <button type="button" className="btn btn--danger profile__clear" onClick={clearWatchLater}>
            <Trash2 size={16} /> {t('watchlater.clearAll')}
          </button>
        )}
      </section>

      <section className="profile__section">
        <h2 className="profile__section-title">
          <User size={18} /> {t('profile.history')}
        </h2>

        {watchHistory.length === 0 ? (
          <div className="empty empty--compact">
            <p className="empty__title">{t('history.empty')}</p>
            <p className="empty__hint">{t('history.emptyHint')}</p>
          </div>
        ) : (
          <ul className="skillbars">
            {watchHistory.map((entry) => {
              const v = entry.video;
              const pct = Math.max(0, Math.min(100, (entry.progress || 0) * 100));
              return (
                <li
                  key={v.id}
                  className="skillbar"
                  onClick={() => navigate('/watch', { v: v.id })}
                  role="button"
                  tabIndex={0}
                >
                  <div className="skillbar__info">
                    <span className="skillbar__title">{v.title}</span>
                    <span className="skillbar__meta">
                      <ProviderBadge providerId={v.provider} />
                      <span>{v.author}</span>
                      <span>•</span>
                      <span>{timeAgo(v.daysAgo, t)}</span>
                    </span>
                  </div>
                  <div className="skillbar__bar" title={formatProgress(entry.progress)}>
                    <div className="skillbar__fill" style={{ width: `${pct}%` }} />
                    <span className="skillbar__pct">{Math.round(pct)}%</span>
                  </div>
                  <button
                    type="button"
                    className="history__remove skillbar__remove"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeWatchHistory(v.id);
                    }}
                    aria-label={t('history.remove')}
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
