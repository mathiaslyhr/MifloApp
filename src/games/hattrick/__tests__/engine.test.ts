import {
  advanceBoard,
  applyMove,
  createNextBoardState,
  createRematchState,
  boardStats,
  boardWinner,
  matchScores,
  statsOf,
  TURN_SECONDS,
  WIN_POINTS,
  passTurn,
  proposeTie,
  respondTie,
  surrender,
  validatePick,
} from '../engine';
import type {Criterion} from '../../../data/football';
import type {GridState} from '../types';

const TAG: (t: string) => Criterion = t => ({kind: 'tag', tag: t});

function twoPlayerState(overrides: Partial<GridState> = {}): GridState {
  return {
    gameType: 'hattrick',
    mode: 'individual',
    rows: [TAG('r0'), TAG('r1'), TAG('r2')],
    cols: [TAG('c0'), TAG('c1'), TAG('c2')],
    board: Array(9).fill(null),
    sides: [
      {id: 'A', color: '#111', name: 'A', memberUserIds: ['A']},
      {id: 'B', color: '#222', name: 'B', memberUserIds: ['B']},
    ],
    order: ['A', 'B'],
    turnUserId: 'A',
    turnDeadline: Number.MAX_SAFE_INTEGER,
    usedFootballerIds: [],
    winner: null,
    ...overrides,
  };
}

describe('applyMove', () => {
  it('claims the cell for the mover and advances the turn', () => {
    const next = applyMove(twoPlayerState(), 0, 'f1', 'A');
    expect(next.board[0]).toEqual({sideId: 'A', footballerId: 'f1'});
    expect(next.turnUserId).toBe('B');
    expect(next.usedFootballerIds).toContain('f1');
  });

  it('detects a three-in-a-row winner', () => {
    let s = twoPlayerState();
    s = applyMove(s, 0, 'f1', 'A'); // A
    s = applyMove(s, 3, 'f2', 'B'); // B
    s = applyMove(s, 1, 'f3', 'A'); // A
    s = applyMove(s, 4, 'f4', 'B'); // B
    s = applyMove(s, 2, 'f5', 'A'); // A → top row
    expect(s.winner).toBe('A');
  });

  it('declares a tie when the board fills with no three-in-a-row', () => {
    // Fill every cell with no line for either side:
    //   A B A
    //   A B B
    //   B A A
    // A takes 0,2,3,7,8 (starter, 5 cells); B takes 1,4,5,6 (4 cells).
    const cells: [number, string][] = [
      [0, 'A'],
      [1, 'B'],
      [2, 'A'],
      [4, 'B'],
      [3, 'A'],
      [5, 'B'],
      [7, 'A'],
      [6, 'B'],
      [8, 'A'],
    ];
    let s = twoPlayerState();
    cells.forEach(([cell, user], i) => {
      // No winner should be declared until the very last cell.
      expect(s.winner).toBeNull();
      s = applyMove(s, cell, `f${i}`, user);
    });
    expect(s.board.every(c => c !== null)).toBe(true);
    expect(s.winner).toBe('tie');
  });
});

describe('passTurn', () => {
  it('advances the turn without claiming a cell', () => {
    const next = passTurn(twoPlayerState(), 'A');
    expect(next.turnUserId).toBe('B');
    expect(next.board.every(c => c === null)).toBe(true);
  });
});

describe('proposeTie / respondTie', () => {
  it('proposing opens an offer the proposer has already accepted', () => {
    const s = proposeTie(twoPlayerState(), 'A');
    expect(s.tieOffer).toEqual({by: 'A', accepted: ['A']});
    expect(s.winner).toBeNull();
  });

  it('ends the game as a tie once every side accepts', () => {
    let s = proposeTie(twoPlayerState(), 'A');
    s = respondTie(s, 'B', true);
    expect(s.winner).toBe('tie');
    // Offer is cleared once resolved.
    expect(s.tieOffer ?? null).toBeNull();
  });

  it('does not tie until the last side accepts (3 players)', () => {
    const three = twoPlayerState({
      sides: [
        {id: 'A', color: '#111', name: 'A', memberUserIds: ['A']},
        {id: 'B', color: '#222', name: 'B', memberUserIds: ['B']},
        {id: 'C', color: '#333', name: 'C', memberUserIds: ['C']},
      ],
      order: ['A', 'B', 'C'],
    });
    let s = proposeTie(three, 'A');
    s = respondTie(s, 'B', true);
    expect(s.winner).toBeNull();
    expect(s.tieOffer?.accepted.sort()).toEqual(['A', 'B']);
    s = respondTie(s, 'C', true);
    expect(s.winner).toBe('tie');
  });

  it('a decline clears the offer without ending the game', () => {
    let s = proposeTie(twoPlayerState(), 'A');
    s = respondTie(s, 'B', false);
    expect(s.winner).toBeNull();
    expect(s.tieOffer ?? null).toBeNull();
  });

  it('accepting is idempotent — re-accepting does not duplicate', () => {
    let s = proposeTie(twoPlayerState(), 'A');
    s = respondTie(s, 'A', true);
    expect(s.tieOffer?.accepted).toEqual(['A']);
  });

  it('proposing is a no-op once the game is decided', () => {
    const s = proposeTie(twoPlayerState({winner: 'A'}), 'B');
    expect(s.tieOffer ?? null).toBeNull();
    expect(s.winner).toBe('A');
  });
});

describe('validatePick', () => {
  it('accepts a footballer matching both axes and rejects reuse', () => {
    // Cell 0 = Argentina ∩ Man City → Sergio Agüero qualifies.
    const s = twoPlayerState({
      rows: [{kind: 'nationality', country: 'Argentina'}, TAG('r1'), TAG('r2')],
      cols: [{kind: 'club', clubId: 'man-city'}, TAG('c1'), TAG('c2')],
    });
    expect(validatePick(s, 0, 'Agüero, Sergio')).toBe(true);
    expect(validatePick(s, 0, 'does-not-exist')).toBe(false);

    const used = {...s, usedFootballerIds: ['Agüero, Sergio']};
    expect(validatePick(used, 0, 'Agüero, Sergio')).toBe(false);
  });
});

/** Play A to a top-row win from a fresh-ish state. */
function winBoard(s: GridState): GridState {
  s = applyMove(s, 0, `f${Math.random()}`, 'A');
  s = applyMove(s, 3, `f${Math.random()}`, 'B');
  s = applyMove(s, 1, `f${Math.random()}`, 'A');
  s = applyMove(s, 4, `f${Math.random()}`, 'B');
  return applyMove(s, 2, `f${Math.random()}`, 'A');
}

describe('match scores + commentary beats', () => {
  it('gives a point per right answer, and more for three in a row', () => {
    const on = applyMove(twoPlayerState(), 0, 'f1', 'A');
    expect(matchScores(on)).toEqual({A: 1, B: 0});
    const won = winBoard(twoPlayerState());
    expect(won.winner).toBe('A');
    expect(matchScores(won)).toEqual({A: 3 + WIN_POINTS, B: 2});
    expect(won.beat).toEqual({kind: 'goal', sideId: 'A', seq: 1});
  });

  it('a tie goes to whoever has most right', () => {
    let s = applyMove(twoPlayerState({scores: {A: 2, B: 5}}), 0, 'f1', 'A');
    s = applyMove(s, 1, 'f2', 'B');
    s = applyMove(s, 4, 'f3', 'A');
    s = respondTie(proposeTie(s, 'B'), 'A', true);
    expect(s.winner).toBe('tie');
    expect(boardWinner(s)).toBe('A');
    expect(matchScores(s)).toEqual({A: 2 + 2 + WIN_POINTS, B: 5 + 1});
  });

  it('a tie with as many right each is nobody\'s', () => {
    let s = applyMove(twoPlayerState(), 0, 'f1', 'A');
    s = applyMove(s, 1, 'f2', 'B');
    s = respondTie(proposeTie(s, 'B'), 'A', true);
    expect(boardWinner(s)).toBe('tie');
    expect(matchScores(s)).toEqual({A: 1, B: 1});
  });

  it('a wrong answer announces MISSED and a timeout OUT OF TIME', () => {
    const missed = passTurn(twoPlayerState(), 'A', 'missed');
    expect(missed.beat).toEqual({kind: 'missed', sideId: 'A', seq: 1});
    expect(passTurn(twoPlayerState(), 'A', 'missed', {cell: 4, footballerId: 'f9'}).beat).toEqual({
      kind: 'missed', sideId: 'A', seq: 1, cell: 4, footballerId: 'f9',
    });
    const timedOut = passTurn(missed, 'B', 'timeout');
    expect(timedOut.beat).toEqual({kind: 'timeout', sideId: 'B', seq: 2});
    // A deliberate skip stays quiet (keeps the last beat, no replay: same seq).
    const skipped = passTurn(timedOut, 'A');
    expect(skipped.beat).toEqual(timedOut.beat);
  });

  it('the next board carries the scoreline and beat seq; advanceBoard always advances', () => {
    const done = winBoard(twoPlayerState({scores: {A: 0, B: 2}, boardNumber: 3}));
    const next = createNextBoardState(done);
    expect(matchScores(next)).toEqual(matchScores(done));
    expect(next.boardNumber).toBe(4);
    expect(next.winner).toBeNull();
    // The finished board's beat rides along unchanged — clients de-dupe on seq.
    expect(next.beat).toEqual(done.beat);

    // Open-ended: advanceBoard always moves to the next board, carrying the
    // tally — there is no match end to reset to.
    const advanced = advanceBoard(done);
    expect(advanced.boardNumber).toBe(4);
    expect(matchScores(advanced)).toEqual(matchScores(done));
  });
});

describe('stats', () => {
  it('count right, wrong and time, and go on to the next board', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    const fresh = twoPlayerState({turnDeadline: 1_000_000 + TURN_SECONDS * 1000});
    now.mockReturnValue(1_010_000);
    let s = applyMove(fresh, 0, 'f1', 'A');
    now.mockReturnValue(1_040_000);
    s = passTurn(s, 'B', 'missed');
    now.mockReturnValue(1_045_000);
    s = passTurn(s, 'A');
    expect(statsOf(s, 'A')).toEqual({right: 1, wrong: 0, latest: [{id: 'f1', right: true}], turns: 2, ms: 15_000});
    expect(statsOf(s, 'B')).toEqual({right: 0, wrong: 1, latest: [{id: '', right: false}], turns: 1, ms: 30_000});
    expect(boardStats(s, 'A')).toEqual({right: 1, wrong: 0, turns: 2, ms: 15_000, points: 1});
    // The next board goes on counting, but only its own part is saved with it.
    const next = createNextBoardState(s);
    expect(next.stats).toEqual(s.stats);
    expect(boardStats(next, 'A')).toEqual({right: 0, wrong: 0, turns: 0, ms: 0, points: 0});
    // Nobody can spend more than a whole turn, however late the phone noticed.
    now.mockReturnValue(9_000_000);
    expect(statsOf(passTurn(fresh, 'A', 'timeout'), 'A').ms).toBe(TURN_SECONDS * 1000);
    now.mockRestore();
  });
});

describe('createRematchState', () => {
  it('resets the board for the same players, rotating the starter and grid', () => {
    const finished = twoPlayerState({
      winner: 'A',
      board: Array(9).fill({sideId: 'A', footballerId: 'f1'}),
      usedFootballerIds: ['f1'],
      signature: 'prev-signature',
    });
    const next = createRematchState(finished);
    expect(next.sides.map(s => s.id).sort()).toEqual(['A', 'B']);
    expect(next.board.every(cell => cell === null)).toBe(true);
    expect(next.usedFootballerIds).toEqual([]);
    expect(next.winner).toBeNull();
    // Two players: the previous starter never opens twice in a row.
    expect(next.order[0]).not.toBe(finished.order[0]);
    expect(next.signature).toBeDefined();
    expect(next.signature).not.toBe(finished.signature);
  });
});

describe('surrender', () => {
  it('ends the board for the opponent and flags the reason', () => {
    const next = surrender(twoPlayerState({turnUserId: 'A'}), 'A');
    expect(next.winner).toBe('B'); // the other side takes the board
    expect(next.endReason).toBe('surrender');
  });

  it('is a no-op once the board is already decided', () => {
    const s = twoPlayerState({winner: 'A'});
    expect(surrender(s, 'B')).toBe(s);
  });

  it('clears any pending tie offer', () => {
    const s = twoPlayerState({tieOffer: {by: 'A', accepted: ['A']}});
    expect(surrender(s, 'A').tieOffer).toBeNull();
  });
});
