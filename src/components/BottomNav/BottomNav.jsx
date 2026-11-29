import { Disc3, Home, User } from 'lucide-react';
import { useAppContext } from '../../context/AppContext.jsx';
import { navigate, useHashRoute } from '../../utils/router.js';

/**
 * Фикстированная нижняя навигация для телефонов:
 * лента, музыка, профиль. Поиск — через строку в шапке,
 * настройки — через профиль (аватар).
 */
export default function BottomNav() {
  const { t } = useAppContext();
  const route = useHashRoute();

  const items = [
    { name: 'feed', label: t('nav.home'), icon: Home, path: '/feed' },
    { name: 'player', label: t('nav.music'), icon: Disc3, path: '/player' },
    { name: 'profile', label: t('nav.profile'), icon: User, path: '/profile' },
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
