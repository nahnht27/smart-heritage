import { visitorHistoryStorage } from '../visitorHistoryStorage';

const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => mockStore.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      mockStore.set(key, value);
    }),
  },
}));

beforeEach(() => mockStore.clear());

describe('favourites', () => {
  it('toggles an artifact on and off', async () => {
    const artifact = { artifactId: 1, artifactName: 'Trống đồng' };

    expect(await visitorHistoryStorage.isFavorite(1)).toBe(false);
    expect(await visitorHistoryStorage.toggleFavorite(artifact)).toBe(true);
    expect(await visitorHistoryStorage.isFavorite(1)).toBe(true);
    expect(await visitorHistoryStorage.toggleFavorite(artifact)).toBe(false);
    expect(await visitorHistoryStorage.getFavorites()).toEqual([]);
  });

  it('does not lose updates from quick successive taps', async () => {
    await Promise.all([
      visitorHistoryStorage.toggleFavorite({ artifactId: 1, artifactName: 'A' }),
      visitorHistoryStorage.toggleFavorite({ artifactId: 2, artifactName: 'B' }),
    ]);
    const ids = (await visitorHistoryStorage.getFavorites()).map((f) => f.artifactId).sort();
    expect(ids).toEqual([1, 2]);
  });
});

describe('visit history', () => {
  const t0 = new Date('2026-12-13T09:00:00Z');

  it('keeps newest first', async () => {
    await visitorHistoryStorage.recordVisit({ artifactId: 1, artifactName: 'A', type: 'VIEW' }, t0);
    await visitorHistoryStorage.recordVisit(
      { artifactId: 2, artifactName: 'B', type: 'BEACON_TRIGGER' },
      new Date(t0.getTime() + 1000),
    );
    const history = await visitorHistoryStorage.getVisitHistory();
    expect(history.map((h) => h.artifactId)).toEqual([2, 1]);
  });

  it('merges a repeat of the same artifact within 30 seconds', async () => {
    await visitorHistoryStorage.recordVisit(
      { artifactId: 1, artifactName: 'A', type: 'BEACON_TRIGGER' },
      t0,
    );
    await visitorHistoryStorage.recordVisit(
      { artifactId: 1, artifactName: 'A', type: 'VIEW' },
      new Date(t0.getTime() + 10_000),
    );
    expect(await visitorHistoryStorage.getVisitHistory()).toHaveLength(1);

    await visitorHistoryStorage.recordVisit(
      { artifactId: 1, artifactName: 'A', type: 'VIEW' },
      new Date(t0.getTime() + 40_000),
    );
    expect(await visitorHistoryStorage.getVisitHistory()).toHaveLength(2);
  });

  it('keeps at most 50 entries', async () => {
    for (let i = 0; i < 55; i += 1) {
      await visitorHistoryStorage.recordVisit(
        { artifactId: i, artifactName: `A${i}`, type: 'VIEW' },
        new Date(t0.getTime() + i * 60_000),
      );
    }
    const history = await visitorHistoryStorage.getVisitHistory();
    expect(history).toHaveLength(50);
    expect(history[0].artifactId).toBe(54);
  });
});
