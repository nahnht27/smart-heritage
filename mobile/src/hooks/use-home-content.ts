import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { heritageApi, type Artifact, type HeritageSite } from '../services/heritageApi';
import { getOfflinePack, subscribeToOfflinePack } from '../services/offline/store';

const FEATURED_COUNT = 3;

/** Heritage site and featured artifacts shown on the home screen. */
export function useHomeContent() {
  const [sites, setSites] = useState<HeritageSite[]>([]);
  const [featuredArtifacts, setFeaturedArtifacts] = useState<Artifact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Reload the content when the offline pack is downloaded or removed.
  const offlinePack = useSyncExternalStore(
    subscribeToOfflinePack,
    getOfflinePack,
    getOfflinePack,
  );

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const sitesResult = await heritageApi.getHeritageSites();
        if (!mounted) return;
        if (!sitesResult.ok || !sitesResult.data) {
          setError(sitesResult.error || 'Không tải được danh sách di sản');
          return;
        }
        setSites(sitesResult.data);

        const firstSite = sitesResult.data[0];
        if (firstSite) {
          const artifactsResult = await heritageApi.getArtifactsWithThumbnailsBySite(
            firstSite.id,
            FEATURED_COUNT,
          );
          if (!mounted) return;
          if (artifactsResult.ok && artifactsResult.data) {
            // The backend has no "featured" flag, so show a deterministic
            // subset of real data instead of inventing featured content.
            setFeaturedArtifacts(artifactsResult.data);
          }
        }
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
  }, [refreshKey, offlinePack]);

  const retry = useCallback(() => setRefreshKey((key) => key + 1), []);

  return {
    site: sites[0] ?? null,
    featuredArtifacts,
    isLoading,
    error,
    retry,
  };
}
