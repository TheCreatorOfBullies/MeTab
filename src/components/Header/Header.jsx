import { useState } from 'react';
import { PlayCircle, Settings as SettingsIcon, X } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { navigate } from '../../utils/router.js';

/**
 * Шапка: логотип, строка поиска (с подсказками по истории запросов)
 * и кнопка настроек. Полностью адаптивная.
 */
export default function Header() {
  const { t, settings, searchHistory, addSearchHistory, clearSearchHistory } = useAppContext();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const suggestions = query
    ? searchHistory.filter((q) => q.toLowerCase().includes(query.toLowerCase())).slice(0, 6)
    : searchHistory.slice(0, 6);

  const submit = (value) => {
    const q = (value ?? query).trim();
    if (!q) return;
    if (settings.rememberSearchHistory) addSearchHistory(q);
    setFocused(false);
    navigate('/search', { q });
  };

  const clearInput = () => {
    setQuery('');
    navigate('/feed');
  };

  return (
    <header className="header">
      <button
        type="button"
        className="header__logo"
        onClick={() => navigate('/feed')}
        aria-label={t('app.name')}
      >
        <PlayCircle size={26} className="header__logo-icon" />
        <span className="header__logo-text">{t('app.name')}</span>
      </button>

      <div className="header__search">
        {settings.rememberSearchHistory && focused && suggestions.length > 0 && (
          <div className="search-suggest">
            <div className="search-suggest__head">
              <span>{t('search.recent')}</span>
              <button
                type="button"
                className="search-suggest__clear"
                onClick={clearSearchHistory}
              >
                {t('search.clearRecent')}
              </button>
            </div>
            {suggestions.map((q) => (
              <button
                key={q}
                type="button"
                className="search-suggest__item"
                onClick={() => submit(q)}
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <form
          className="header__search-form"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input
            className="header__input"
            type="search"
            value={query}
            placeholder={t('search.placeholder')}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            aria-label={t('nav.search')}
          />
          {query && (
            <button
              type="button"
              className="header__clear"
              onClick={clearInput}
              aria-label="Очистить"
            >
              <X size={16} />
            </button>
          )}
          <button type="submit" className="header__search-btn" aria-label={t('nav.search')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M16.5 16.5 L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </form>
      </div>

      <button
        type="button"
        className="header__settings-btn"
        onClick={() => navigate('/settings')}
        aria-label={t('nav.settings')}
      >
        <SettingsIcon size={22} />
      </button>
    </header>
  );
}
