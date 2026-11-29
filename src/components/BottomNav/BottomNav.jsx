import { Clock, Home, Search, Settings as SettingsIcon } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { navigate, useHashRoute } from '../../utils/router.js';

/**
 * Фикстированная нижняя навигация для телефонов.
 */
export default function BottomNav() {
  const { t } = useAppContext();
  const route = useHashRoute();

  const items = [
    { name: 'feed', label: t('nav.home'), icon: Home, path: '/feed' },
    { name: 'search', label: t('nav.search'), icon: Search, path: '/search' },
    { name: 'history', label: t('nav.history'), icon: Clock, path: '/history' },
    { name: 'settings', label: t('nav.settings'), icon: SettingsIcon, path: '/settings' },
  ];

  return (
    <nav className="bottomnav">
      {items.map((item) => {
        const active = route.name === item.name;
        const Icon = item.icon;
        return (
          <button
            key={item.name}
            type="button"
            className={`bottomnav__item ${active ? 'bottomnav__item--active' : ''}`}
            onClick={() => navigate(item.path)}
            aria-label={item.label}
          >
            <Icon size={22} />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
