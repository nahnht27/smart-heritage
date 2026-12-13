import { useCallback, useEffect, useMemo, useState } from 'react';
import { heritageApi, type Artifact } from '../services/heritageApi';
import { filterArtifacts } from '../utils/artifact';

/** Artifacts (optionally of one site) with a client-side search filter. */
export function useArtifactList(siteId?: string) {
  const [artifacts, setArtifacts] = useState<Artifact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const result = siteId
          ? await heritageApi.getArtifactsWithThumbnailsBySite(siteId)
          : await heritageApi.getArtifactsWithThumbnails();
        if (!mounted) return;
        if (!result.ok || !result.data) {
          setError(result.error || 'Không tải được danh sách hiện vật');
          return;
        }
        setArtifacts(result.data);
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
  }, [refreshKey, siteId]);

  const filtered = useMemo(() => filterArtifacts(artifacts, search), [artifacts, search]);
  const retry = useCallback(() => setRefreshKey((key) => key + 1), []);

  return { artifacts, filtered, isLoading, error, search, setSearch, retry };
}
