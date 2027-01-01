/** Who stands where in the lobby: eleven spots in a 4-3-3, and a bench for the rest. */

export type Spot = {name: string; /** Percent across and down the pitch. */ x: number; y: number};

export const SPOTS: readonly Spot[] = [
  {name: 'GK', x: 50, y: 89},
  {name: 'LB', x: 13, y: 65},
  {name: 'CB', x: 38, y: 70},
  {name: 'CB', x: 62, y: 70},
  {name: 'RB', x: 87, y: 65},
  {name: 'CM', x: 23, y: 39},
  {name: 'DM', x: 50, y: 46},
  {name: 'CM', x: 77, y: 39},
  {name: 'LW', x: 17, y: 15},
  {name: 'ST', x: 50, y: 10},
  {name: 'RW', x: 83, y: 15},
];

/** Where you land before you pick for yourself: the captain in the middle, then spread out. */
const LANDING = [6, 9, 0, 8, 10, 2, 3, 5, 7, 1, 4];

/** A spot someone took, and when. */
export type Pick = {userId: string; spot: number; at: number};

/**
 * Every phone runs this on the same people and picks, so all of them agree. Two
 * who want the same spot: the first one gets it. Anyone without a spot gets the
 * next free one in the order they joined, and after eleven they sit on the bench.
 */
export function lineUp<P extends {userId: string}>(
  players: readonly P[],
  picks: readonly Pick[],
): {spots: (P | null)[]; bench: P[]} {
  const spots: (P | null)[] = SPOTS.map(() => null);
  const left = new Map(players.map(p => [p.userId, p]));
  [...picks]
    .sort((a, b) => a.at - b.at || a.userId.localeCompare(b.userId))
    .forEach(({userId, spot}) => {
      const player = left.get(userId);
      if (player && spots[spot] === null) {
        spots[spot] = player;
        left.delete(userId);
      }
    });
  const bench: P[] = [];
  left.forEach(player => {
    const free = LANDING.find(i => spots[i] === null);
    if (free === undefined) {
      bench.push(player);
    } else {
      spots[free] = player;
    }
  });
  return {spots, bench};
}
