/**
 * Smart Heritage - Test cho Visitor Interaction API Service (LTJ-34)
 *
 * Tuân theo contract docs/integration/api-contract.md.
 */
import { apiClient } from '../api';
import { authStorage } from '../authStorage';
import {
  flushPendingInteractions,
  interactionApi,
  __resetVisitorIdForTest,
  type InteractionType,
} from '../interactionApi';
import { visitorStorage } from '../visitorStorage';
import {
  countQueuedInteractions,
  enqueueInteraction,
} from '../offline/interactionQueue';

jest.mock('../api', () => ({
  apiClient: {
    post: jest.fn(),
  },
}));

jest.mock('../authStorage', () => ({
  authStorage: {
    getToken: jest.fn(),
  },
}));

jest.mock('../visitorStorage', () => ({
  visitorStorage: {
    getVisitorId: jest.fn(),
    __resetForTest: jest.fn(),
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  const memory = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => memory.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        memory.set(key, value);
      }),
    },
  };
});

// Real queue behaviour, with enqueue observable.
jest.mock('../offline/interactionQueue', () => {
  const actual = jest.requireActual('../offline/interactionQueue');
  return {
    ...actual,
    enqueueInteraction: jest.fn(actual.enqueueInteraction),
  };
});

const mockEnqueue = enqueueInteraction as jest.Mock;
const mockPost = apiClient.post as jest.Mock;
const mockGetToken = authStorage.getToken as jest.Mock;
const mockGetVisitorId = visitorStorage.getVisitorId as jest.Mock;
const VISITOR_ID = '11111111-1111-4111-8111-111111111111';

const baseEvent = {
  eventId: '550e8400-e29b-41d4-a716-446655440000',
  artifactId: 101,
  interactionType: 'VIEW' as InteractionType,
  languageCode: 'vi',
  startedAt: '2026-10-24T10:00:00Z',
  interactedAt: '2026-10-24T10:00:00Z',
};

describe('interactionApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    __resetVisitorIdForTest();
    mockGetToken.mockResolvedValue('fake-token');
    mockGetVisitorId.mockResolvedValue(VISITOR_ID);
  });

  // Leave no queued events or running flush for the next test.
  afterEach(async () => {
    mockPost.mockReset();
    mockPost.mockResolvedValue({ data: {}, error: null, status: 201, ok: true });
    await flushPendingInteractions();
    await flushPendingInteractions();
  });

  it('lưu lại sự kiện khi mất mạng để gửi sau, giữ nguyên eventId', async () => {
    mockPost.mockResolvedValue({ data: null, error: 'offline', status: 0, ok: false });

    await interactionApi.recordInteraction(baseEvent);

    expect(mockEnqueue).toHaveBeenCalledWith({
      body: expect.objectContaining({ eventId: baseEvent.eventId, visitorId: VISITOR_ID }),
      authToken: 'fake-token',
    });
  });

  it('không lưu lại sự kiện bị máy chủ từ chối hẳn', async () => {
    mockPost.mockResolvedValue({ data: null, error: 'bad', status: 400, ok: false });

    await interactionApi.recordInteraction(baseEvent);

    expect(mockEnqueue).not.toHaveBeenCalled();
  });

  it('gửi sự kiện VIEW thành công và trả về ok', async () => {
    mockPost.mockResolvedValue({ data: { interactionId: 5 }, error: null, status: 201, ok: true });

    const result = await interactionApi.recordInteraction(baseEvent);

    expect(mockPost).toHaveBeenCalledWith(
      'interactions',
      expect.objectContaining({
        artifactId: 101,
        interactionType: 'VIEW',
        languageCode: 'vi',
      }),
      expect.objectContaining({ token: 'fake-token' }),
    );
    expect(mockPost.mock.calls[0][1].visitorId).toBe(VISITOR_ID);
    expect(result.ok).toBe(true);
    expect(result.status).toBe(201);
    expect(result.error).toBeNull();
    expect(mockPost.mock.calls[0][1].eventId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('khi chưa đăng nhập, vẫn gửi sự kiện ẩn danh không kèm token', async () => {
    mockGetToken.mockResolvedValue(null);
    mockPost.mockResolvedValue({ data: { interactionId: 6 }, error: null, status: 201, ok: true });

    const result = await interactionApi.recordInteraction(baseEvent);

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockPost.mock.calls[0][1].visitorId).toBe(VISITOR_ID);
    expect(mockPost.mock.calls[0][2].token).toBeUndefined();
    expect(result.ok).toBe(true);
    expect(result.status).toBe(201);
  });

  it('khi API trả lỗi, không crash', async () => {
    mockPost.mockResolvedValue({ data: null, error: 'Server error', status: 500, ok: false });

    const result = await interactionApi.recordInteraction(baseEvent);

    expect(result.ok).toBe(false);
    expect(result.status).toBe(500);
    expect(result.error).toBe('Server error');
  });

  it('khi xảy ra lỗi mạng, không crash', async () => {
    mockPost.mockRejectedValue(new Error('Network error'));

    const result = await interactionApi.recordInteraction(baseEvent);

    expect(result.ok).toBe(false);
    expect(result.status).toBe(0);
    expect(result.error).toBe('Network error');
  });

  it('gửi payload đúng schema contract', async () => {
    mockPost.mockResolvedValue({ data: {}, error: null, status: 201, ok: true });

    await interactionApi.recordInteraction({
      ...baseEvent,
      endedAt: '2026-10-24T10:00:30Z',
    });

    const body = mockPost.mock.calls[0][1];
    expect(body.eventId).toBeDefined();
    expect(body.artifactId).toBe(101);
    expect(body.interactionType).toBe('VIEW');
    expect(body.languageCode).toBe('vi');
    expect(body.startedAt).toBe('2026-10-24T10:00:00Z');
    expect(body.endedAt).toBe('2026-10-24T10:00:30Z');
    expect(body.interactedAt).toBe('2026-10-24T10:00:00Z');
    expect(body.visitorId).toBe(VISITOR_ID);
    expect(body.userId).toBeUndefined();
    expect(body.beaconId).toBeNull();
    expect(body.durationSeconds).toBeUndefined();
  });


  it('gửi sự kiện BEACON_TRIGGER kèm beaconId', async () => {
    mockPost.mockResolvedValue({ data: { interactionId: 9 }, error: null, status: 201, ok: true });

    const result = await interactionApi.recordInteraction({
      ...baseEvent,
      interactionType: 'BEACON_TRIGGER',
      beaconId: 7,
    });

    const body = mockPost.mock.calls[0][1];
    expect(body.interactionType).toBe('BEACON_TRIGGER');
    expect(body.beaconId).toBe(7);
    expect(result.ok).toBe(true);
  });

  it('giữ nguyên eventId khi retry cùng một event', async () => {
    const eventId = '550e8400-e29b-41d4-a716-446655440000';
    mockPost.mockResolvedValue({ data: {}, error: null, status: 201, ok: true });

    await interactionApi.recordInteraction({ ...baseEvent, eventId });
    await interactionApi.recordInteraction({ ...baseEvent, eventId });

    const calls = mockPost.mock.calls;
    expect(calls[0][1].eventId).toBe(eventId);
    expect(calls[1][1].eventId).toBe(eventId);
    expect(calls.length).toBe(2);
  });

  it('reuses the same eventId when one failed event is retried', async () => {
    mockPost
      .mockResolvedValueOnce({ data: null, error: 'Server error', status: 500, ok: false })
      .mockResolvedValueOnce({ data: { interactionId: 7 }, error: null, status: 200, ok: true });

    const first = await interactionApi.recordInteraction(baseEvent);
    const retry = await interactionApi.recordInteraction(baseEvent);

    expect(first.ok).toBe(false);
    expect(retry.ok).toBe(true);
    expect(mockPost.mock.calls.map((call) => call[1].eventId)).toEqual([
      baseEvent.eventId,
      baseEvent.eventId,
    ]);
  });

  describe('gửi bù từ hàng đợi', () => {
    const offline = { data: null, error: 'offline', status: 0, ok: false };
    const created = { data: {}, error: null, status: 201, ok: true };
    const unauthorized = { data: null, error: 'unauthorized', status: 401, ok: false };

    /** Records one event while offline, then forgets the failed first send. */
    async function recordOffline(token: string | null) {
      mockGetToken.mockResolvedValue(token);
      mockPost.mockResolvedValue(offline);
      await interactionApi.recordInteraction(baseEvent);
      mockPost.mockClear();
    }

    it('sự kiện ẩn danh vẫn gửi ẩn danh dù lúc gửi bù đã đăng nhập', async () => {
      await recordOffline(null);
      mockGetToken.mockResolvedValue('token-b');
      mockPost.mockResolvedValue(created);

      await flushPendingInteractions();

      expect(mockPost).toHaveBeenCalledTimes(1);
      expect(mockPost.mock.calls[0][2].token).toBeUndefined();
    });

    it('dùng token lúc ghi, không dùng token hiện tại', async () => {
      await recordOffline('token-a');
      mockGetToken.mockResolvedValue('token-b');
      mockPost.mockResolvedValue(created);

      await flushPendingInteractions();

      expect(mockPost).toHaveBeenCalledTimes(1);
      expect(mockPost.mock.calls[0][2].token).toBe('token-a');
    });

    it('token đã lưu bị 401 thì gửi lại ẩn danh một lần rồi xoá khỏi hàng đợi', async () => {
      await recordOffline('token-a');
      mockPost.mockResolvedValueOnce(unauthorized).mockResolvedValueOnce(created);

      expect(await flushPendingInteractions()).toBe(1);

      expect(mockPost).toHaveBeenCalledTimes(2);
      expect(mockPost.mock.calls[0][2].token).toBe('token-a');
      expect(mockPost.mock.calls[1][2]?.token).toBeUndefined();
      expect(mockPost.mock.calls[1][1]).toEqual(mockPost.mock.calls[0][1]);
      expect(await countQueuedInteractions()).toBe(0);
    });

    it('lần ẩn danh cũng bị 401 thì bỏ sự kiện, không lặp', async () => {
      await recordOffline('token-a');
      mockPost.mockResolvedValue(unauthorized);

      expect(await flushPendingInteractions()).toBe(0);

      expect(mockPost).toHaveBeenCalledTimes(2);
      expect(await countQueuedInteractions()).toBe(0);
    });

    it('lần ẩn danh gặp lỗi tạm thời thì giữ sự kiện', async () => {
      await recordOffline('token-a');
      mockPost.mockResolvedValueOnce(unauthorized).mockResolvedValueOnce(offline);

      await flushPendingInteractions();

      expect(await countQueuedInteractions()).toBe(1);
    });

    it('không đưa token vào body gửi đi', async () => {
      mockGetToken.mockResolvedValue('token-a');
      mockPost.mockResolvedValueOnce(offline).mockResolvedValueOnce(created);

      await interactionApi.recordInteraction(baseEvent);
      await flushPendingInteractions();

      expect(mockPost).toHaveBeenCalledTimes(2);
      for (const [, body] of mockPost.mock.calls) {
        expect(body).not.toHaveProperty('authToken');
        expect(JSON.stringify(body)).not.toContain('token-a');
      }
    });
  });
});
