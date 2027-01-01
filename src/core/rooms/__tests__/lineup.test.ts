import {lineUp, SPOTS} from '../lineup';

const people = (n: number) => Array.from({length: n}, (_, i) => ({userId: `u${i}`}));
const where = (spots: ({userId: string} | null)[], id: string) => spots.findIndex(p => p?.userId === id);

test('everyone gets a spot of their own, and number twelve sits on the bench', () => {
  const {spots, bench} = lineUp(people(13), []);
  expect(new Set(spots.map(p => p?.userId)).size).toBe(SPOTS.length);
  expect(bench.map(p => p.userId)).toEqual(['u11', 'u12']);
  expect(SPOTS[where(spots, 'u0')].name).toBe('DM');
});

test('a pick moves you, and the first one to pick keeps the spot', () => {
  const picks = [
    {userId: 'u2', spot: 0, at: 20},
    {userId: 'u1', spot: 0, at: 10},
  ];
  const {spots} = lineUp(people(3), picks);
  expect(where(spots, 'u1')).toBe(0);
  expect(where(spots, 'u2')).toBeGreaterThan(0);
});

test('someone on the bench can take a free spot, and picks from people who left do not count', () => {
  const players = people(12);
  const {spots, bench} = lineUp(players.slice(1), [
    {userId: 'u0', spot: 6, at: 1},
    {userId: 'u11', spot: 6, at: 2},
  ]);
  expect(where(spots, 'u11')).toBe(6);
  expect(bench).toEqual([]);
});
