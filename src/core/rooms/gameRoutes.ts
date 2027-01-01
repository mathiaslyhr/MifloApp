/** The page each online game is played on, by the room's `gameType`. */
const ROUTES = {
  hattrick: 'Hattrick',
  'red-card': 'RedCard',
  offside: 'Offside',
  'cult-hero': 'CultHero',
} as const;

export type GameRoute = (typeof ROUTES)[keyof typeof ROUTES];

export function gameRoute(gameType: string): GameRoute | undefined {
  return (ROUTES as Record<string, GameRoute>)[gameType];
}
