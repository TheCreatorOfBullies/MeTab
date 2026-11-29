import { useCallback, useEffect, useRef, useState } from 'react';
import { aggregateBrowse, aggregateSearch } from '../services/search.js';
import { providers } from '../services/providers/index.js';
import { useAppContext } from '../context/AppContext.jsx';

const PAGE_SIZE = 30;

/**
 * Грузитель ленты: либо результаты поиска (по категории),
 * либо aggregated browse-лента из всех хостингов с бесконечной
 * прокруткой (каждая страница — запрос во все провайдеры).
 */
export function useFeed({ query, category, refreshKey = 0 }) {
  const { settings } = useAppContext();
  const feedMode = settings.feedMode || 'recommendations';

  const isFeed = feedMode === 'recommendations';
  const isSearch = Boolean(query);
  const canBrowse = isFeed && !isSearch;

  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState(null);
  const pageRef = useRef(0);
  const loadingRef = useRef(false);

  const browseActiveProviders = providers.filter(
    (p) => p.enabled && typeof p.browse === 'function',
  ).length;

  const load = useCallback(async () => {
    if (!canBrowse) {
      if (!query) {
        setVideos([]);
        setHasMore(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const found = await aggregateSearch({
          query,
          category,
          providers: providers.filter((p) => p.enabled),
        });
        setVideos(found);
        setHasMore(false);
      } catch (err) {
        setError(err.message || 'Ошибка загрузки');
        setVideos([]);
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const found = await aggregateBrowse({ page: 0, category });
      pageRef.current = 0;
      setVideos(found);
      setHasMore(browseActiveProviders > 0 && found.length >= PAGE_SIZE);
    } catch (err) {
      setError(err.message || 'Ошибка загрузки');
      setVideos([]);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }, [canBrowse, query, category, browseActiveProviders]);

  const loadMore = useCallback(async () => {
    if (!canBrowse || loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoadingMore(true);
    try {
      const nextPage = pageRef.current + 1;
      const found = await aggregateBrowse({ page: nextPage, category });
      pageRef.current = nextPage;
      setVideos((prev) => {
        const seen = new Set(prev.map((v) => v.id));
        const fresh = found.filter((v) => !seen.has(v.id));
        return [...prev, ...fresh];
      });
      setHasMore(found.length >= PAGE_SIZE);
    } catch {
      /* окно ошибки не роняет ленту */
    } finally {
      setLoadingMore(false);
      loadingRef.current = false;
    }
  }, [canBrowse, hasMore]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  return { videos, loading, loadingMore, hasMore, error, loadMore };
}
