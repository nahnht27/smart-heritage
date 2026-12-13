import { useCallback, useEffect, useState } from 'react';
import { visitorHistoryStorage } from '../services/visitorHistoryStorage';

/** Whether one artifact is a favourite, and a toggle for it. */
export function useFavorite(artifact: { id: number; name: string } | null) {
  const [isFavorite, setIsFavorite] = useState(false);
  const artifactId = artifact?.id;
  const artifactName = artifact?.name;

  useEffect(() => {
    let mounted = true;
    if (artifactId === undefined) {
      return;
    }
    void visitorHistoryStorage.isFavorite(artifactId).then((value) => {
      if (mounted) setIsFavorite(value);
    });
    return () => {
      mounted = false;
    };
  }, [artifactId]);

  const toggle = useCallback(async () => {
    if (artifactId === undefined || artifactName === undefined) {
      return;
    }
    setIsFavorite(await visitorHistoryStorage.toggleFavorite({ artifactId, artifactName }));
  }, [artifactId, artifactName]);

  return { isFavorite, toggle };
}
