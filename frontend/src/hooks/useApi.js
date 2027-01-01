import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { getErrorMessage } from '../utilities/format';

/**
 * Reusable data-fetching hook with loading, error, and manual refetch support.
 */
export function useApiQuery(url, { immediate = true, deps = [] } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState('');

  const fetchData = useCallback(async () => {
    if (!url) return null;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(url);
      setData(res.data.data);
      return res.data.data;
    } catch (err) {
      setError(getErrorMessage(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    if (immediate) {
      fetchData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchData, immediate, ...deps]);

  return { data, setData, loading, error, refetch: fetchData };
}
