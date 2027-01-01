import type {TFunction} from 'i18next';
import {endReasonLine, nameFor} from '../result';
import type {RankedState} from '../types';

const t = ((key: string, opts?: object) =>
  opts ? `${key} ${JSON.stringify(opts)}` : key) as unknown as TFunction;

const state = (over: Partial<RankedState>) =>
  ({
    players: [
      {userId: 'me', name: 'Ada'},
      {userId: 'opp', name: 'Bo'},
    ],
    scores: {me: 2, opp: 1},
    matchWinner: 'me',
    ...over,
  }) as unknown as RankedState;

test('looks a player up by id', () => {
  expect(nameFor(state({}), 'opp')).toBe('Bo');
  expect(nameFor(null, 'opp')).toBe('');
});

test('says who ran out of time', () => {
  expect(endReasonLine(state({endReason: 'timeout'}), 'me', t)).toBe(
    'rankedHattrick.reasonTimeoutOpp {"name":"Bo"}',
  );
  expect(endReasonLine(state({endReason: 'timeout', matchWinner: 'opp'}), 'me', t)).toBe(
    'rankedHattrick.reasonTimeoutYou',
  );
});

test('a match decided on the boards shows my score first', () => {
  expect(endReasonLine(state({endReason: 'boards'}), 'me', t)).toBe(
    'rankedHattrick.reasonBoards {"a":2,"b":1}',
  );
});
