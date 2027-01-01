/**
 * Tic-Tac-Toe game logic — pure functions over `GridState`. Runs identically on
 * every device (the player whose turn it is computes the next state and sends it
 * via `play_move`; the server only checks it's their turn).
 */
import {getById, matches} from '../../data/football';
import {playerColors} from '../../theme/colors';
import type {GameStats} from '../../core/stats/totals';
import {generateGrid, gridSignature, type Grid} from './grid';
import type {Beat, Cell, GridState, Guess, Side, SideStats} from './types';

/** Seconds each player gets to make a move before their turn passes. */
export const TURN_SECONDS = 120;
const TURN_MS = TURN_SECONDS * 1000;

/** What winning a board is worth, on top of one point for every right answer. */
export const WIN_POINTS = 3;

/** Right answers per side on this board. */
function rightAnswers(state: GridState): Record<string, number> {
  const right = Object.fromEntries(state.sides.map(s => [s.id, 0]));
  state.board.forEach(cell => {
    if (cell) {
      right[cell.sideId] = (right[cell.sideId] ?? 0) + 1;
    }
  });
  return right;
}

/**
 * Who the board goes to: three in a row, or the most right answers when nobody
 * got a line. 'tie' when that is level too, null while it is still on.
 */
export function boardWinner(state: GridState): string | 'tie' | null {
  if (state.winner !== 'tie') {
    return state.winner;
  }
  const right = rightAnswers(state);
  const most = Math.max(...Object.values(right));
  const best = state.sides.filter(s => right[s.id] === most);
  return best.length === 1 ? best[0].id : 'tie';
}

/**
 * Points so far: those brought along from earlier boards, one per right answer
 * on this one, and `WIN_POINTS` for winning it. Worked out from the board, so it
 * also holds when the server ends it with an agreed tie.
 */
export function matchScores(state: GridState): Record<string, number> {
  const right = rightAnswers(state);
  const winner = boardWinner(state);
  return Object.fromEntries(
    state.sides.map(s => [
      s.id,
      (state.scores?.[s.id] ?? 0) + right[s.id] + (winner === s.id ? WIN_POINTS : 0),
    ]),
  );
}

/** How many guesses are kept to show. */
const LATEST = 30;

const NO_STATS: SideStats = {right: 0, wrong: 0, latest: [], turns: 0, ms: 0};

export const statsOf = (state: GridState, sideId: string): SideStats =>
  state.stats?.[sideId] ?? NO_STATS;

/** What is saved about a side when a board is over: this board only, so they can be added up. */
export function boardStats(state: GridState, sideId: string): GameStats {
  const now = statsOf(state, sideId);
  const before = state.statsBefore?.[sideId] ?? NO_STATS;
  return {
    right: now.right - before.right,
    wrong: now.wrong - before.wrong,
    turns: now.turns - before.turns,
    ms: now.ms - before.ms,
    points: matchScores(state)[sideId] - (state.scores?.[sideId] ?? 0),
  };
}

/** The stats with the turn that just ended counted in. */
function countTurn(state: GridState, userId: string, guess?: Guess): GridState['stats'] {
  const side = sideOfUser(state, userId);
  if (!side) {
    return state.stats;
  }
  const was = statsOf(state, side.id);
  const spent = Date.now() - (state.turnDeadline - TURN_MS);
  return {
    ...state.stats,
    [side.id]: {
      right: was.right + (guess?.right ? 1 : 0),
      wrong: was.wrong + (guess && !guess.right ? 1 : 0),
      latest: guess ? [...was.latest, guess].slice(-LATEST) : was.latest,
      turns: was.turns + 1,
      ms: was.ms + Math.min(TURN_MS, Math.max(0, spent)),
    },
  };
}

/** 1-based board number (states from before matches count as board 1). */
export function boardNumberOf(state: GridState): number {
  return state.boardNumber ?? 1;
}

function nextBeat(state: GridState, beat: Omit<Beat, 'seq'>): Beat {
  return {...beat, seq: (state.beat?.seq ?? 0) + 1};
}

/** Fisher–Yates shuffle (used to randomise who starts). */
function shuffled<T>(items: readonly T[]): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LINES: readonly number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

type RosterEntry = {userId: string; name: string};

/** Build the initial state for Individual mode from the grid + roster. */
export function createIndividualState(
  grid: Grid,
  roster: RosterEntry[],
  opts: {avoidStarter?: string} = {},
): GridState {
  // Randomise the turn order so the starter isn't always the host. If the same
  // player would start again (avoidStarter), swap them out of the lead so the
  // opener rotates round-to-round.
  const order = shuffled(roster.map(p => p.userId));
  if (opts.avoidStarter && order.length > 1 && order[0] === opts.avoidStarter) {
    const swapWith = 1 + Math.floor(Math.random() * (order.length - 1));
    [order[0], order[swapWith]] = [order[swapWith], order[0]];
  }
  const sides: Side[] = roster.map((p, i) => ({
    id: p.userId,
    color: playerColors[i % playerColors.length],
    name: p.name,
    memberUserIds: [p.userId],
  }));
  return {
    gameType: 'hattrick',
    mode: 'individual',
    rows: grid.rows,
    cols: grid.cols,
    board: Array(9).fill(null) as Cell[],
    sides,
    order,
    turnUserId: order[0],
    turnDeadline: Date.now() + TURN_MS,
    usedFootballerIds: [],
    winner: null,
    scores: Object.fromEntries(roster.map(p => [p.userId, 0])),
    boardNumber: 1,
    matchWinner: null,
    beat: null,
    signature: gridSignature(grid),
  };
}

/**
 * The next board of the SAME match: fresh grid, scores carried, board count
 * up one. The finished board's beat rides along (same seq) so clients keep a
 * comparable de-dupe counter without replaying the moment.
 */
export function createNextBoardState(state: GridState): GridState {
  return {
    ...createRematchState(state),
    scores: matchScores(state),
    stats: state.stats,
    statsBefore: state.stats,
    boardNumber: boardNumberOf(state) + 1,
    beat: state.beat ?? null,
  };
}

/**
 * What the "play again / next board" action means right now: mid-match it
 * advances to the next board; after a decided match it starts a fresh match.
 */
export function advanceBoard(state: GridState): GridState {
  return state.matchWinner
    ? {...createRematchState(state), beat: state.beat ?? null}
    : createNextBoardState(state);
}

/**
 * A fresh "Play again" state for the same players: a new grid that avoids
 * repeating the finished one, and a starter rotated off whoever opened it.
 */
export function createRematchState(state: GridState): GridState {
  const roster = state.sides.map(s => ({
    userId: s.memberUserIds[0],
    name: s.name,
  }));
  const grid = generateGrid(Math.random, {
    avoid: state.signature ? [state.signature] : [],
  });
  return createIndividualState(grid, roster, {
    avoidStarter: state.order[0],
  });
}

/** The row + col criteria that meet at a cell. */
export function cellCriteria(state: GridState, cellIndex: number) {
  return {row: state.rows[Math.floor(cellIndex / 3)], col: state.cols[cellIndex % 3]};
}

/** The side a user plays for (individual: themselves; teams: their team). */
export function sideOfUser(state: GridState, userId: string): Side | undefined {
  return state.sides.find(s => s.memberUserIds.includes(userId));
}

/** Is this footballer a valid claim for this cell? */
export function validatePick(
  state: GridState,
  cellIndex: number,
  footballerId: string,
): boolean {
  if (state.winner || state.board[cellIndex]) {
    return false;
  }
  if (state.usedFootballerIds.includes(footballerId)) {
    return false;
  }
  const f = getById(footballerId);
  if (!f) {
    return false;
  }
  const {row, col} = cellCriteria(state, cellIndex);
  return matches(f, row) && matches(f, col);
}

function nextTurn(order: string[], current: string): string {
  const i = order.indexOf(current);
  return order[(i + 1) % order.length];
}

function computeWinner(board: Cell[], _sidesUnused?: Side[]): string | 'tie' | null {
  for (const [a, b, c] of LINES) {
    const s = board[a]?.sideId;
    if (s && board[b]?.sideId === s && board[c]?.sideId === s) {
      return s;
    }
  }
  if (board.every(cell => cell !== null)) {
    // Board full with no three-in-a-row: nobody connected a line, so it's a tie.
    // (Cell counts are irrelevant — winning requires an actual line.)
    return 'tie';
  }
  return null;
}

/** Claim a cell for `userId`'s side and advance the turn. Assumes a valid pick. */
export function applyMove(
  state: GridState,
  cellIndex: number,
  footballerId: string,
  userId: string,
): GridState {
  const side = sideOfUser(state, userId);
  if (!side) {
    return state;
  }
  const board = state.board.slice();
  board[cellIndex] = {sideId: side.id, footballerId};
  // A full board with no three-in-a-row is a genuine 'tie'.
  const winner = computeWinner(board);
  return {
    ...state,
    board,
    usedFootballerIds: [...state.usedFootballerIds, footballerId],
    winner,
    stats: countTurn(state, userId, {id: footballerId, right: true}),
    beat: winner && winner !== 'tie' ? nextBeat(state, {kind: 'goal', sideId: winner}) : state.beat ?? null,
    turnUserId: winner ? state.turnUserId : nextTurn(state.order, userId),
    turnDeadline: winner ? state.turnDeadline : Date.now() + TURN_MS,
  };
}

/**
 * A wrong guess, a timeout or a deliberate skip: no claim, the turn passes.
 * `reason` announces the moment to every device ("MISSED!" / "OUT OF TIME");
 * a plain skip stays quiet.
 * `guess` is the wrong answer, so every phone can show it.
 */
export function passTurn(
  state: GridState,
  userId: string,
  reason?: 'missed' | 'timeout',
  guess?: {cell: number; footballerId: string},
): GridState {
  if (state.winner) {
    return state;
  }
  return {
    ...state,
    stats: countTurn(
      state,
      userId,
      reason === 'missed' ? {id: guess?.footballerId ?? '', right: false} : undefined,
    ),
    turnUserId: nextTurn(state.order, userId),
    turnDeadline: Date.now() + TURN_MS,
    beat: reason
      ? nextBeat(state, {kind: reason, sideId: sideOfUser(state, userId)?.id, ...guess})
      : state.beat ?? null,
  };
}

/**
 * Concede the current board (solo vs AI): it ends at once, the other side takes
 * it, and `endReason: 'surrender'` tells the view to reveal "what could have
 * been" in the empty cells. No-op once the board is decided.
 */
export function surrender(state: GridState, userId: string): GridState {
  if (state.winner) {
    return state;
  }
  const side = sideOfUser(state, userId);
  if (!side) {
    return state;
  }
  const opponent = state.sides.find(s => s.id !== side.id);
  return {
    ...state,
    winner: opponent ? opponent.id : 'tie',
    endReason: 'surrender',
    tieOffer: null,
  };
}

/**
 * Propose ending the game in a mutual tie (used when nobody knows another
 * answer). The proposer implicitly accepts; a fresh proposal replaces any
 * pending one. Any player may propose, not just the turn-holder. No-op once the
 * game is decided.
 */
export function proposeTie(state: GridState, userId: string): GridState {
  if (state.winner) {
    return state;
  }
  const side = sideOfUser(state, userId);
  if (!side) {
    return state;
  }
  return finalizeTie(state, {by: side.id, accepted: [side.id]});
}

/**
 * Respond to a pending tie offer. Accepting adds the side to the tally and — once
 * every side has accepted — ends the game as `winner: 'tie'`. Declining clears
 * the offer so play resumes. No-op if there's no offer or the game is decided.
 */
export function respondTie(
  state: GridState,
  userId: string,
  accept: boolean,
): GridState {
  if (state.winner || !state.tieOffer) {
    return state;
  }
  const side = sideOfUser(state, userId);
  if (!side) {
    return state;
  }
  if (!accept) {
    return {...state, tieOffer: null};
  }
  const accepted = state.tieOffer.accepted.includes(side.id)
    ? state.tieOffer.accepted
    : [...state.tieOffer.accepted, side.id];
  return finalizeTie(state, {...state.tieOffer, accepted});
}

/** Apply a tie offer, collapsing to `winner: 'tie'` once all sides have accepted. */
function finalizeTie(state: GridState, offer: NonNullable<GridState['tieOffer']>): GridState {
  const everyoneAccepted = state.sides.every(s => offer.accepted.includes(s.id));
  if (everyoneAccepted) {
    return {...state, winner: 'tie', tieOffer: null};
  }
  return {...state, tieOffer: offer};
}
