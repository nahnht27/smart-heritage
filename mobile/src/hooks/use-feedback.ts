import { useCallback, useEffect, useState } from 'react';
import {
  feedbackStorage,
  validateFeedback,
  type FeedbackEntry,
} from '../services/feedbackStorage';

const DEFAULT_TARGET = 'Chuyến tham quan';

/** Form state and local persistence for visitor feedback. */
export function useFeedback() {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSent, setJustSent] = useState(false);
  const [entries, setEntries] = useState<FeedbackEntry[]>([]);

  useEffect(() => {
    let mounted = true;
    void feedbackStorage.getFeedbackList().then((list) => {
      if (mounted) setEntries(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const changeRating = useCallback((value: number) => {
    setRating(value);
    setError(null);
    setJustSent(false);
  }, []);

  const changeComment = useCallback((value: string) => {
    setComment(value);
    setJustSent(false);
  }, []);

  const submit = useCallback(async () => {
    const problem = validateFeedback({ rating, comment });
    setError(problem);
    if (problem) {
      return;
    }

    setIsSubmitting(true);
    try {
      await feedbackStorage.submitFeedback({
        targetName: DEFAULT_TARGET,
        rating,
        comment,
      });
      setEntries(await feedbackStorage.getFeedbackList());
      setRating(0);
      setComment('');
      setJustSent(true);
    } finally {
      setIsSubmitting(false);
    }
  }, [rating, comment]);

  return {
    rating,
    comment,
    error,
    isSubmitting,
    justSent,
    entries,
    setRating: changeRating,
    setComment: changeComment,
    submit,
  };
}
