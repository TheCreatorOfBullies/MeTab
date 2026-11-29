import { Clock, Disc3, Film, History, Home, ListMusic, Radio, Settings as SettingsIcon } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { navigate, useHashRoute } from '../../utils/router.js';
import { CATEGORIES } from '../../services/categories.js';
import { providers } from '../../services/providers/index.js';

/**
 * Боковая навигация (дисплей ≥ 900 px): разделы, категории и список
 * хостингов. На маленьких экранах заменяется BottomNav.
 */
export default function Sidebar() {
  const { t } = useAppContext();
  const route = useHashRoute();

  const navItems = [
    { name: 'feed', label: t('nav.home'), icon: Home, path: '/feed' },
    { name: 'watchlater', label: t('nav.watchlater'), icon: Clock, path: '/watchlater' },
    { name: 'history', label: t('nav.history'), icon: History, path: '/history' },
    { name: 'player', label: t('nav.player'), icon: Disc3, path: '/player' },
    { name: 'settings', label: t('nav.settings'), icon: SettingsIcon, path: '/settings' },
  ];

  return (
    <aside className="sidebar">
      <nav className="sidebar__nav">
        {navItems.map((item) => {
          const active = route.name === item.name;
          const Icon = item.icon;
          return (
            <button
              key={item.name}
              type="button"
              className={`sidebar__item ${active ? 'sidebar__item--active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`sidebar__item ${route.name === 'player' && route.params?.view === 'library' ? 'sidebar__item--active' : ''}`}
          onClick={() => navigate('/player', { view: 'library' })}
        >
          <ListMusic size={20} />
          <span>{t('nav.media')}</span>
        </button>
      </nav>

      <div className="sidebar__section">
        <h2 className="sidebar__heading">
          <Film size={16} /> {t('nav.categories')}
        </h2>
        <div className="sidebar__sources">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="sidebar__source"
              onClick={() => navigate('/feed', { cat: cat.id })}
            >
              <span className="provider-badge" style={{ background: 'var(--bg-active)', color: 'var(--text-dim)' }}>
                {t(cat.labelKey).slice(0, 2)}
              </span>
              <span>{t(cat.labelKey)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="sidebar__section">
        <h2 className="sidebar__heading">
          <Radio size={16} /> {t('nav.sources')}
        </h2>
        <div className="sidebar__sources">
          {providers.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`sidebar__source ${!p.enabled ? 'sidebar__source--disabled' : ''}`}
              title={p.name}
              style={{ '--badge-accent': p.accent }}
              onClick={() => navigate('/search', { q: p.name })}
            >
              <span className="provider-badge">{p.badge}</span>
              <span>{p.name}</span>
              {!p.enabled && <span className="sidebar__source-off">не подключён</span>}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
