/**
 * Favourites and visit history, kept on the device.
 *
 * Nothing here is sent to the server. Every operation swallows storage errors,
 * so a failing disk can never break the visitor flow.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type VisitType = 'BEACON_TRIGGER' | 'VIEW';

export interface FavoriteArtifact {
  artifactId: number;
  artifactName: string;
  savedAt: string;
}

export interface VisitHistoryItem {
  id: string;
  artifactId: number;
  artifactName: string;
  type: VisitType;
  visitedAt: string;
}

const FAVORITES_KEY = '@smart_heritage:favorites';
const HISTORY_KEY = '@smart_heritage:visit_history';
const MAX_HISTORY = 50;
/** An artifact opened right after a beacon alert counts as one visit. */
const DUPLICATE_WINDOW_MS = 30_000;

let tail: Promise<unknown> = Promise.resolve();

/** Serializes read-modify-write cycles so quick taps cannot lose updates. */
function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = tail.then(task, task);
  tail = run.catch(() => undefined);
  return run;
}

async function readList<T>(key: string): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

async function writeList(key: string, items: unknown[]): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Best effort.
  }
}

export const visitorHistoryStorage = {
  getFavorites(): Promise<FavoriteArtifact[]> {
    return exclusive(() => readList<FavoriteArtifact>(FAVORITES_KEY));
  },

  isFavorite(artifactId: number): Promise<boolean> {
    return exclusive(async () => {
      const favorites = await readList<FavoriteArtifact>(FAVORITES_KEY);
      return favorites.some((item) => item.artifactId === artifactId);
    });
  },

  /** Adds or removes the artifact. Resolves with whether it is now a favourite. */
  toggleFavorite(artifact: {
    artifactId: number;
    artifactName: string;
  }): Promise<boolean> {
    return exclusive(async () => {
      const favorites = await readList<FavoriteArtifact>(FAVORITES_KEY);
      const exists = favorites.some((item) => item.artifactId === artifact.artifactId);

      if (exists) {
        await writeList(
          FAVORITES_KEY,
          favorites.filter((item) => item.artifactId !== artifact.artifactId),
        );
        return false;
      }

      await writeList(FAVORITES_KEY, [
        { ...artifact, savedAt: new Date().toISOString() },
        ...favorites,
      ]);
      return true;
    });
  },

  /** Newest first. */
  getVisitHistory(): Promise<VisitHistoryItem[]> {
    return exclusive(() => readList<VisitHistoryItem>(HISTORY_KEY));
  },

  recordVisit(
    entry: { artifactId: number; artifactName: string; type: VisitType },
    now: Date = new Date(),
  ): Promise<void> {
    return exclusive(async () => {
      const history = await readList<VisitHistoryItem>(HISTORY_KEY);
      const latest = history[0];

      if (
        latest &&
        latest.artifactId === entry.artifactId &&
        now.getTime() - new Date(latest.visitedAt).getTime() < DUPLICATE_WINDOW_MS
      ) {
        return;
      }

      const item: VisitHistoryItem = {
        ...entry,
        id: `${now.getTime()}-${entry.artifactId}`,
        visitedAt: now.toISOString(),
      };
      await writeList(HISTORY_KEY, [item, ...history].slice(0, MAX_HISTORY));
    });
  },
};
