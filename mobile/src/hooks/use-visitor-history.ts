import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  visitorHistoryStorage,
  type FavoriteArtifact,
  type VisitHistoryItem,
} from '../services/visitorHistoryStorage';

/** Favourites and visit history, reloaded each time the screen gains focus. */
export function useVisitorHistory() {
  const [favorites, setFavorites] = useState<FavoriteArtifact[]>([]);
  const [history, setHistory] = useState<VisitHistoryItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([
        visitorHistoryStorage.getFavorites(),
        visitorHistoryStorage.getVisitHistory(),
      ]).then(([nextFavorites, nextHistory]) => {
        if (active) {
          setFavorites(nextFavorites);
          setHistory(nextHistory);
        }
      });
      return () => {
        active = false;
      };
    }, []),
  );

  return { favorites, history };
}
