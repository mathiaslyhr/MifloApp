/** Adds up the numbers saved with each game (0053). No backend, so it is easy to test. */

/** What a game saves about one player. Each game decides which numbers it has. */
export type GameStats = Record<string, number>;

/** The sum of every number, over the games that have any. */
export function addStats(games: readonly (GameStats | null | undefined)[]): GameStats {
  const sum: GameStats = {};
  games.forEach(stats =>
    Object.entries(stats ?? {}).forEach(([key, value]) => {
      if (typeof value === 'number') {
        sum[key] = (sum[key] ?? 0) + value;
      }
    }),
  );
  return sum;
}

/** Your own totals, one line per game: games, wins and every number added up. */
export function totalsByGame(
  results: readonly {gameType: string; isWinner: boolean; stats: GameStats | null}[],
): Record<string, {games: number; wins: number; stats: GameStats}> {
  const out: Record<string, {games: number; wins: number; stats: GameStats}> = {};
  results.forEach(r => {
    const was = out[r.gameType] ?? {games: 0, wins: 0, stats: {}};
    out[r.gameType] = {
      games: was.games + 1,
      wins: was.wins + (r.isWinner ? 1 : 0),
      stats: addStats([was.stats, r.stats]),
    };
  });
  return out;
}
