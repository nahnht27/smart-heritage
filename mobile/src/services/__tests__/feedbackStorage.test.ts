import { feedbackStorage, MAX_COMMENT_LENGTH, validateFeedback } from '../feedbackStorage';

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

describe('validateFeedback', () => {
  it('requires a rating from 1 to 5', () => {
    expect(validateFeedback({ rating: 0, comment: '' })).not.toBeNull();
    expect(validateFeedback({ rating: 6, comment: '' })).not.toBeNull();
    expect(validateFeedback({ rating: 3.5, comment: '' })).not.toBeNull();
    expect(validateFeedback({ rating: 5, comment: '' })).toBeNull();
  });

  it('limits the comment length', () => {
    expect(
      validateFeedback({ rating: 4, comment: 'x'.repeat(MAX_COMMENT_LENGTH + 1) }),
    ).not.toBeNull();
    expect(validateFeedback({ rating: 4, comment: 'x'.repeat(MAX_COMMENT_LENGTH) })).toBeNull();
  });
});

describe('feedbackStorage', () => {
  it('stores entries newest first with a trimmed comment', async () => {
    await feedbackStorage.submitFeedback(
      { targetName: 'Chuyến tham quan', rating: 4, comment: ' tốt ' },
      new Date('2026-12-13T09:00:00Z'),
    );
    await feedbackStorage.submitFeedback(
      { targetName: 'Chuyến tham quan', rating: 5, comment: '' },
      new Date('2026-12-13T10:00:00Z'),
    );

    const list = await feedbackStorage.getFeedbackList();
    expect(list.map((e) => e.rating)).toEqual([5, 4]);
    expect(list[1].comment).toBe('tốt');
  });
});
