import type { CardProgress, CardStatus } from "./types";

export type ReviewRating = 1 | 2 | 3 | 4; // 1: Again, 2: Hard, 3: Good, 4: Easy

export interface SrsResult {
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  status: CardStatus;
  next_review_at: string;
  label: string;
}

/**
 * Clean SM-2 Spaced Repetition calculation
 */
export function calculateNextReview(
  current: CardProgress | undefined,
  rating: ReviewRating,
  now = new Date()
): SrsResult {
  let ease = current?.ease_factor ?? 2.5;
  let interval = current?.interval_days ?? 0;
  let reps = current?.repetitions ?? 0;

  if (rating === 1) {
    // Again -> reset repetitions, review in 10 minutes
    reps = 0;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
    const nextDate = new Date(now.getTime() + 10 * 60 * 1000);
    return {
      ease_factor: Number(ease.toFixed(2)),
      interval_days: 0,
      repetitions: 0,
      status: "learning",
      next_review_at: nextDate.toISOString(),
      label: "10 phút",
    };
  }

  if (rating === 2) {
    // Hard
    ease = Math.max(1.3, ease - 0.15);
    interval = reps === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
    reps += 1;
  } else if (rating === 3) {
    // Good
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 4;
    else interval = Math.round(interval * ease);
    reps += 1;
  } else {
    // Easy
    ease = Math.min(3.0, ease + 0.15);
    if (reps === 0) interval = 4;
    else if (reps === 1) interval = 7;
    else interval = Math.round(interval * ease * 1.3);
    reps += 1;
  }

  const nextDate = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);
  const status: CardStatus =
    interval >= 14 ? "mastered" : reps >= 2 ? "review" : "learning";

  return {
    ease_factor: Number(ease.toFixed(2)),
    interval_days: interval,
    repetitions: reps,
    status,
    next_review_at: nextDate.toISOString(),
    label: interval === 1 ? "1 ngày" : `${interval} ngày`,
  };
}

export function isCardDue(progress: CardProgress | undefined, now = new Date()): boolean {
  if (!progress) return true;
  return new Date(progress.next_review_at).getTime() <= now.getTime();
}

export function previewRatingLabels(current: CardProgress | undefined): Record<ReviewRating, string> {
  return {
    1: calculateNextReview(current, 1).label,
    2: calculateNextReview(current, 2).label,
    3: calculateNextReview(current, 3).label,
    4: calculateNextReview(current, 4).label,
  };
}
