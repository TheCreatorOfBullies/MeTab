import { useAppContext } from '../../context/AppContext.jsx';
import { CATEGORIES } from '../../services/categories.js';

/**
 * Фильтр ленты по категориям (развлечения / фильмы и сериалы / музыка / прочее).
 */
export default function CategoryChips({ value, onChange }) {
  const { t } = useAppContext();

  return (
    <div className="chips">
      <button
        type="button"
        className={`chip ${value === 'all' ? 'chip--active' : ''}`}
        onClick={() => onChange('all')}
      >
        {t('feed.title')}
      </button>
      {CATEGORIES.map((cat) => (
        <button
          key={cat.id}
          type="button"
          className={`chip ${value === cat.id ? 'chip--active' : ''}`}
          onClick={() => onChange(cat.id)}
        >
          {t(cat.labelKey)}
        </button>
      ))}
    </div>
  );
}
