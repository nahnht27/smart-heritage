import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  countQueuedInteractions,
  enqueueInteraction,
  flushInteractionQueue,
} from '../offline/interactionQueue';

jest.mock('@react-native-async-storage/async-storage', () => {
  const memory = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => memory.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        memory.set(key, value);
      }),
      removeItem: jest.fn(async (key: string) => {
        memory.delete(key);
      }),
    },
  };
});

const entry = (eventId: string, authToken: string | null = null) => ({
  body: { eventId },
  authToken,
});

const drain = () =>
  flushInteractionQueue(async () => ({ ok: true, status: 201 }));

afterEach(async () => {
  await drain();
});

describe('hàng đợi tương tác offline', () => {
  it('không lưu trùng cùng một eventId', async () => {
    await Promise.all([
      enqueueInteraction(entry('a')),
      enqueueInteraction(entry('a')),
      enqueueInteraction(entry('b')),
    ]);

    expect(await countQueuedInteractions()).toBe(2);
  });

  it('dừng lại và giữ sự kiện khi vẫn mất mạng', async () => {
    await enqueueInteraction(entry('a'));
    await enqueueInteraction(entry('b'));
    const send = jest.fn(async () => ({ ok: false, status: 0 }));

    expect(await flushInteractionQueue(send)).toBe(0);
    expect(send).toHaveBeenCalledTimes(1);
    expect(await countQueuedInteractions()).toBe(2);
  });

  it('gửi theo thứ tự và bỏ sự kiện bị máy chủ từ chối hẳn', async () => {
    await enqueueInteraction(entry('a'));
    await enqueueInteraction(entry('b'));
    const order: string[] = [];

    const sent = await flushInteractionQueue(async (event) => {
      order.push(event.body.eventId);
      return event.body.eventId === 'a'
        ? { ok: false, status: 404 }
        : { ok: true, status: 201 };
    });

    expect(order).toEqual(['a', 'b']);
    expect(sent).toBe(1);
    expect(await countQueuedInteractions()).toBe(0);
  });

  it('không mất sự kiện được thêm trong lúc đang gửi', async () => {
    await enqueueInteraction(entry('a'));

    await flushInteractionQueue(async () => {
      await enqueueInteraction(entry('late'));
      return { ok: true, status: 201 };
    });

    expect(await countQueuedInteractions()).toBe(1);
  });

  it('giữ token đã ghi cùng sự kiện, tách khỏi body', async () => {
    await enqueueInteraction(entry('a', 'token-a'));
    const send = jest.fn(async () => ({ ok: true, status: 201 }));

    await flushInteractionQueue(send);

    expect(send).toHaveBeenCalledWith({
      body: { eventId: 'a' },
      authToken: 'token-a',
    });
  });

  it('đọc được entry định dạng cũ và coi như ẩn danh', async () => {
    await AsyncStorage.setItem(
      '@smart_heritage:pending_interactions',
      JSON.stringify([{ eventId: 'old', artifactId: 1 }]),
    );
    await enqueueInteraction(entry('old', 'token-a'));
    const send = jest.fn(async () => ({ ok: true, status: 201 }));

    expect(await flushInteractionQueue(send)).toBe(1);
    expect(send).toHaveBeenCalledWith({
      body: { eventId: 'old', artifactId: 1 },
      authToken: null,
    });
    expect(await countQueuedInteractions()).toBe(0);
  });
});
