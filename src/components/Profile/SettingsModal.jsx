import { useRef, useState } from 'react';
import { Eraser, Languages, Trash2, X } from 'lucide-react';
import { useAppContext, useAvatarUrl } from '../../context/AppContext.jsx';
import { languages } from '../../i18n/index.js';
import { putFile } from '../../services/media/idb.js';
import Avatar from '../common/Avatar.jsx';

const AVATAR_COLORS = [
  '#ff2d55',
  '#3ea6ff',
  '#7c5cff',
  '#ff6a00',
  '#00c853',
  '#ff4d4d',
  '#9c27b0',
  '#00b0ff',
];

/**
 * Окно настроек (открывается из профиля по клику на аватар):
 * вверху центр — круг с аватаром и ник (оба редактируемы),
 * ниже — все настройки приложения.
 */
export default function SettingsModal({ open, onClose }) {
  const {
    t,
    settings,
    updateSettings,
    updateProfile,
    clearWatchHistory,
    clearSearchHistory,
    clearWatchLater,
    clearSearchLibrary,
    watchHistory,
    searchHistory,
    watchLater,
  } = useAppContext();
  const avatarUrl = useAvatarUrl();

  const [nicknameDraft, setNicknameDraft] = useState(settings.nickname || '');
  const avatarInputRef = useRef(null);

  if (!open) return null;

  const saveNickname = () => {
    updateProfile({ nickname: nicknameDraft.trim().slice(0, 40) });
  };

  const pickColor = (color) => {
    updateProfile({ avatarColor: color, avatarFileId: null });
  };

  const onAvatarPicked = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const id = `avatar_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    try {
      await putFile(id, file);
      updateProfile({ avatarFileId: id });
    } catch {
      /* файл не помещался — игнорируем */
    }
  };

  return (
    <div className="modal__overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal__close" onClick={onClose} aria-label={t('profile.close')}>
          <X size={20} />
        </button>

        <h1 className="modal__title">
          <Languages size={20} className="page__title-icon" /> {t('profile.settings')}
        </h1>

        <div className="modal__profile">
          <div className="modal__avatar-wrap">
            <Avatar url={avatarUrl} color={settings.avatarColor} name={settings.nickname || t('nav.profile')} size={110} />
            <button
              type="button"
              className="btn btn--ghost modal__avatar-btn"
              onClick={() => avatarInputRef.current?.click()}
            >
              {t('profile.changeAvatar')}
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={onAvatarPicked}
              hidden
            />
          </div>

          <div className="modal__nickname">
            <label className="modal__label">{t('profile.nickname')}</label>
            <div className="modal__nickname-row">
              <input
                className="music__input"
                value={nicknameDraft}
                onChange={(e) => setNicknameDraft(e.target.value)}
                onBlur={saveNickname}
                onKeyDown={(e) => e.key === 'Enter' && saveNickname()}
                placeholder={t('profile.nicknamePlaceholder')}
                maxLength={40}
                autoFocus
              />
              <button type="button" className="btn btn--primary" onClick={saveNickname}>
                OK
              </button>
            </div>
          </div>

          <div className="modal__avatar-colors">
            {AVATAR_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                className={`avatar-color ${settings.avatarColor === color && !settings.avatarFileId ? 'avatar-color--active' : ''}`}
                style={{ background: color }}
                onClick={() => pickColor(color)}
                aria-label={color}
              />
            ))}
          </div>
        </div>

        <section className="settings__section">
          <h2 className="settings__heading">{t('settings.language')}</h2>
          <div className="settings__languages">
            {languages.map((lang) => (
              <button
                key={lang.code}
                type="button"
                className={`btn ${settings.lang === lang.code ? 'btn--primary' : 'btn--ghost'}`}
                onClick={() => updateSettings({ lang: lang.code })}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </section>

        <section className="settings__section">
          <label className="settings__row">
            <div>
              <div className="settings__row-title">{t('settings.rememberSearch')}</div>
              <div className="settings__row-hint">{t('settings.rememberSearchHint')}</div>
            </div>
            <input
              type="checkbox"
              className="switch"
              checked={settings.rememberSearchHistory}
              onChange={(e) => updateSettings({ rememberSearchHistory: e.target.checked })}
            />
          </label>

          <label className="settings__row">
            <div>
              <div className="settings__row-title">{t('settings.persistSearch')}</div>
              <div className="settings__row-hint">{t('settings.persistSearchHint')}</div>
            </div>
            <input
              type="checkbox"
              className="switch"
              checked={settings.persistSearchResults}
              onChange={(e) => updateSettings({ persistSearchResults: e.target.checked })}
            />
          </label>

          <label className="settings__row">
            <div>
              <div className="settings__row-title">{t('settings.formFeed')}</div>
              <div className="settings__row-hint">{t('settings.formFeedHint')}</div>
            </div>
            <input
              type="checkbox"
              className="switch"
              checked={settings.formFeed}
              onChange={(e) => updateSettings({ formFeed: e.target.checked })}
            />
          </label>

          <label className="settings__row">
            <div>
              <div className="settings__row-title">{t('settings.autoWatchLater')}</div>
              <div className="settings__row-hint">{t('settings.autoWatchLaterHint')}</div>
            </div>
            <input
              type="checkbox"
              className="switch"
              checked={settings.autoWatchLater}
              onChange={(e) => updateSettings({ autoWatchLater: e.target.checked })}
            />
          </label>
        </section>

        <section className="settings__section">
          <div className="settings__row">
            <div>
              <div className="settings__row-title">
                {t('settings.clearWatchHistory')}
                {watchHistory.length > 0 && <span className="settings__count">{watchHistory.length}</span>}
              </div>
            </div>
            <button
              type="button"
              className="btn btn--danger"
              disabled={watchHistory.length === 0}
              onClick={clearWatchHistory}
            >
              <Eraser size={16} /> {t('settings.clearWatchHistory')}
            </button>
          </div>

          <div className="settings__row">
            <div>
              <div className="settings__row-title">
                {t('settings.clearWatchLater')}
                {watchLater.length > 0 && <span className="settings__count">{watchLater.length}</span>}
              </div>
            </div>
            <button
              type="button"
              className="btn btn--danger"
              disabled={watchLater.length === 0}
              onClick={clearWatchLater}
            >
              <Trash2 size={16} /> {t('settings.clearWatchLater')}
            </button>
          </div>

          <div className="settings__row">
            <div>
              <div className="settings__row-title">
                {t('settings.clearSearchHistory')}
                {searchHistory.length > 0 && <span className="settings__count">{searchHistory.length}</span>}
              </div>
            </div>
            <button
              type="button"
              className="btn btn--danger"
              disabled={searchHistory.length === 0}
              onClick={clearSearchHistory}
            >
              <Trash2 size={16} /> {t('settings.clearSearchHistory')}
            </button>
          </div>

          <div className="settings__row">
            <div>
              <div className="settings__row-title">{t('settings.resetFeed')}</div>
            </div>
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => clearSearchLibrary()}
            >
              <Trash2 size={16} /> {t('settings.resetFeed')}
            </button>
          </div>
        </section>

        <p className="settings__note">{t('settings.storageInfo')}</p>
      </div>
    </div>
  );
}
