import { Eraser, Languages, Trash2 } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { languages } from '../../i18n/index.js';

/**
 * Настройки: язык интерфейса, тумблеры истории поиска и формирования ленты,
 * очистка истории просмотров и истории поиска.
 */
export default function Settings() {
  const {
    t,
    settings,
    updateSettings,
    clearWatchHistory,
    clearSearchHistory,
    watchHistory,
    searchHistory,
  } = useAppContext();

  return (
    <div className="page settings">
      <h1 className="page__title">
        <Languages size={20} className="page__title-icon" /> {t('settings.title')}
      </h1>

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
      </section>

      <p className="settings__note">{t('settings.storageInfo')}</p>
    </div>
  );
}
