import { Clock, Home, Radio, Settings as SettingsIcon } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { navigate } from '../../utils/router.js';
import { providers } from '../../services/providers/index.js';
import { useHashRoute } from '../../utils/router.js';

/**
 * Боковая навигация (дисплей ≥ 900 px). На маленьких экранах
 * заменяется BottomNav, а список источников переезжает в ленту.
 */
export default function Sidebar() {
  const { t } = useAppContext();
  const route = useHashRoute();

  const navItems = [
    { name: 'feed', label: t('nav.home'), icon: Home, path: '/feed' },
    { name: 'history', label: t('nav.history'), icon: Clock, path: '/history' },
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
      </nav>

      <div className="sidebar__section">
        <h2 className="sidebar__heading">
          <Radio size={16} /> {t('nav.sources')}
        </h2>
        <div className="sidebar__sources">
          {providers.map((p) => (
            <button
              key={p.id}
              type="button"
              className="sidebar__source"
              title={p.name}
              style={{ '--badge-accent': p.accent }}
              onClick={() => navigate('/search', { q: p.name })}
            >
              <span className="provider-badge">{p.badge}</span>
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
