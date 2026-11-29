import { getProvider } from '../../services/providers/index.js';

/**
 * Цветная нашивка хостинга — как у YouTube, но с цветом каждого источника.
 */
export default function ProviderBadge({ providerId, size = 'sm' }) {
  const provider = getProvider(providerId);
  if (!provider) return null;

  return (
    <span
      className={`provider-badge provider-badge--${size}`}
      title={provider.name}
      style={{ '--badge-accent': provider.accent }}
    >
      {provider.badge}
    </span>
  );
}
