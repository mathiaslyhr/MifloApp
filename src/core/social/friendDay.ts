/** What a friend's published results and presence say about their day. */
import type {TFunction} from 'i18next';
import type {DailyGame, DayCellStatus} from '../daily/dailyLog';
import {MAX_ACTIVE_AGE_MIN, type Presence} from './presence';
import type {PublishedResult} from './types';

/** What one row on a person card shows — a friend's published state, or my
 * local state (only mine may carry an answer; published rows never do). */
export type ChipCell = {
  status: DayCellStatus;
  right: number | null;
  wrong: number | null;
  answer: string | null;
};

/** A friend's today cells from their published rows — status + right/wrong
 * counts only, never an answer (the wire cannot carry one). The wire carries
 * wrong in `score`, right in `total` (null on pre-right-count rows → 0). */
export function friendCellsFor(
  results: PublishedResult[],
  todayKey: string,
): Map<DailyGame, ChipCell> {
  const map = new Map<DailyGame, ChipCell>();
  for (const r of results) {
    if (r.dateKey === todayKey) {
      map.set(r.game, {status: r.status, right: r.total ?? 0, wrong: r.score, answer: null});
    }
  }
  return map;
}

/** A friend's best live streak — only today's rows are trusted for streaks. */
export function friendStreak(results: PublishedResult[], todayKey: string): number {
  let best = 0;
  for (const r of results) {
    if (r.dateKey === todayKey && r.streak > best) {
      best = r.streak;
    }
  }
  return best;
}

/** "Active 14 min ago" caption; nothing when online (the dot) or unknown. Beyond
 * two weeks the number stops climbing — it freezes at "Active 14 days ago". */
export function formatLastActive(presence: Presence, t: TFunction): string | null {
  if (presence.online || presence.minutesAgo === null) {
    return null;
  }
  const m = Math.min(presence.minutesAgo, MAX_ACTIVE_AGE_MIN);
  if (m < 60) {
    return t('social.activeMinutes', {count: m});
  }
  if (m < 24 * 60) {
    return t('social.activeHours', {count: Math.floor(m / 60)});
  }
  return t('social.activeDays', {count: Math.floor(m / (24 * 60))});
}
