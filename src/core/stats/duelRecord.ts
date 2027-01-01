/** Adds up the games between two people. No backend, so it is easy to test. */

import type {GameStats} from './totals';

export type Outcome = 'win' | 'draw' | 'loss';

export type DuelGame = {
  playedAt: string;
  players: number;
  won: boolean;
  lost: boolean;
  gameType?: string;
  /** What the game saved about each of you. Add them up with `addStats`. */
  mine?: GameStats | null;
  theirs?: GameStats | null;
};

export type DuelRecord = {
  games: number;
  you: number;
  them: number;
  /** Oldest first, so the newest is on the right. */
  lastFive: Outcome[];
  lastPlayedAt: string;
};

/** Games with more than two players are parties, not duels, and do not count. */
export function duelRecord(newestFirst: readonly DuelGame[]): DuelRecord {
  const duels = newestFirst.filter(g => g.players === 2);
  const outcomes = duels.map((g): Outcome => (g.won === g.lost ? 'draw' : g.won ? 'win' : 'loss'));
  return {
    games: duels.length,
    you: outcomes.filter(o => o === 'win').length,
    them: outcomes.filter(o => o === 'loss').length,
    lastFive: outcomes.slice(0, 5).reverse(),
    lastPlayedAt: duels[0]?.playedAt ?? '',
  };
}
