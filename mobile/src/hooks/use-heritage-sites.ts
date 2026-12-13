import { useCallback, useEffect, useState } from 'react';
import { heritageApi, type HeritageSite } from '../services/heritageApi';

export function useHeritageSites() {
  const [sites, setSites] = useState<HeritageSite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await heritageApi.getHeritageSites();
        if (!mounted) return;
        if (!result.ok || !result.data) {
          setError(result.error || 'Không tải được danh sách di sản');
          return;
        }
        setSites(result.data);
      } catch {
        if (mounted) setError('Lỗi kết nối mạng. Vui lòng thử lại.');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    load();
    return () => {
      mounted = false;
    };
  }, [refreshKey]);

  const retry = useCallback(() => setRefreshKey((key) => key + 1), []);

  return { sites, isLoading, error, retry };
}
