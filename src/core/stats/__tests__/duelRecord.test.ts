import {duelRecord, type DuelGame} from '../duelRecord';

const game = (result: string, day: number, players = 2): DuelGame => ({
  playedAt: `2027-01-0${day}`,
  players,
  won: result === 'W',
  lost: result === 'L',
});

test('counts wins on both sides and keeps the last five, newest to the right', () => {
  const r = duelRecord(['L', 'W', 'D', 'W', 'L', 'W'].map((x, i) => game(x, 9 - i)));
  expect(r).toMatchObject({games: 6, you: 3, them: 2, lastPlayedAt: '2027-01-09'});
  expect(r.lastFive).toEqual(['loss', 'win', 'draw', 'win', 'loss']);
});

test('a party is not a duel', () => {
  expect(duelRecord([game('W', 2, 4), game('L', 1)])).toMatchObject({games: 1, you: 0, them: 1});
});

test('nobody has played yet', () => {
  expect(duelRecord([])).toMatchObject({games: 0, lastFive: [], lastPlayedAt: ''});
});
