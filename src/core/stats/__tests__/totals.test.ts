import {addStats, totalsByGame} from '../totals';

it('adds up what each game saved, and lives with games that saved nothing', () => {
  expect(addStats([{right: 3, ms: 100}, null, {right: 1, wrong: 2}])).toEqual({right: 4, wrong: 2, ms: 100});
  expect(
    totalsByGame([
      {gameType: 'hattrick', isWinner: true, stats: {right: 3}},
      {gameType: 'hattrick', isWinner: false, stats: null},
      {gameType: 'offside', isWinner: true, stats: {right: 1}},
    ]),
  ).toEqual({
    hattrick: {games: 2, wins: 1, stats: {right: 3}},
    offside: {games: 1, wins: 1, stats: {right: 1}},
  });
});
