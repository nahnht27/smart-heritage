/**
 * Visitor ratings and comments, kept on the device.
 *
 * The backend has no feedback endpoint for the mobile app yet, so feedback is
 * stored locally and the screens say so.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface FeedbackEntry {
  id: string;
  targetName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export const MAX_COMMENT_LENGTH = 500;
const FEEDBACK_KEY = '@smart_heritage:feedback_entries';
const MAX_ENTRIES = 100;

let tail: Promise<unknown> = Promise.resolve();

function exclusive<T>(task: () => Promise<T>): Promise<T> {
  const run = tail.then(task, task);
  tail = run.catch(() => undefined);
  return run;
}

async function read(): Promise<FeedbackEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(FEEDBACK_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as FeedbackEntry[]) : [];
  } catch {
    return [];
  }
}

/** Returns an error message for an invalid submission, or null when valid. */
export function validateFeedback(input: {
  rating: number;
  comment: string;
}): string | null {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return 'Vui lòng chọn số sao từ 1 đến 5.';
  }
  if (input.comment.trim().length > MAX_COMMENT_LENGTH) {
    return `Góp ý không được dài quá ${MAX_COMMENT_LENGTH} ký tự.`;
  }
  return null;
}

export const feedbackStorage = {
  /** Newest first. */
  getFeedbackList(): Promise<FeedbackEntry[]> {
    return exclusive(read);
  },

  submitFeedback(
    input: { targetName: string; rating: number; comment: string },
    now: Date = new Date(),
  ): Promise<FeedbackEntry> {
    return exclusive(async () => {
      const entry: FeedbackEntry = {
        id: `${now.getTime()}`,
        targetName: input.targetName,
        rating: input.rating,
        comment: input.comment.trim(),
        createdAt: now.toISOString(),
      };

      try {
        const existing = await read();
        await AsyncStorage.setItem(
          FEEDBACK_KEY,
          JSON.stringify([entry, ...existing].slice(0, MAX_ENTRIES)),
        );
      } catch {
        // Best effort; the entry is still returned to the caller.
      }
      return entry;
    });
  },
};
