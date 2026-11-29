import { useCallback, useEffect, useState } from 'react';
import { aggregateSearch } from '../services/search.js';

/**
 * Хоук для выполнения агрегированного поиска.
 * Сохраняет состояние загрузки и результат, чтобы UI мог отображать спиннер.
 */
export function useSearch(query) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(async (q) => {
    const trimmed = (q || '').trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const found = await aggregateSearch(trimmed);
      setResults(found);
    } catch (err) {
      setError(err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    run(query);
  }, [query, run]);

  return { results, loading, error, rerun: () => run(query) };
}
