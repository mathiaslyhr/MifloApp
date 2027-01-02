import {intersection, type Criterion} from '../../../data/football';
import {bundledSnapshot, hydrate} from '../../../data/football/store';
import {axisPool, CLUB_AXES, isFamous, isKnown, isOutsideClub} from '../axes';
import {
  ANSWERS_PER_CELL,
  generateGrid,
  HARD,
  hasDisjointAssignment,
  OWN_PER_CELL,
  TRICKY,
  type Grid,
} from '../grid';

describe('hasDisjointAssignment', () => {
  it('rejects pools that only look solvable via a shared player', () => {
    // Two cells both rely on "a": counts say 1 each, but he can only fill one.
    expect(hasDisjointAssignment([['a'], ['a'], ['b']], 1)).toBe(false);
    // Three cells sharing the same two players: 2 per cell by count, but only
    // two distinct footballers exist for six slots.
    expect(
      hasDisjointAssignment([['a', 'b'], ['a', 'b'], ['a', 'b']], 2),
    ).toBe(false);
  });

  it('accepts pools with enough distinct players, even when shared', () => {
    expect(hasDisjointAssignment([['a', 'b'], ['a', 'c'], ['a', 'd']], 1)).toBe(
      true,
    );
    // Needs the augmenting path: greedy could burn "a"+"b" on the first cell.
    expect(
      hasDisjointAssignment(
        [
          ['a', 'b', 'c', 'd'],
          ['a', 'b', 'e', 'f'],
          ['c', 'd', 'e', 'f'],
        ],
        2,
      ),
    ).toBe(true);
    expect(hasDisjointAssignment([], 2)).toBe(true);
  });
});

describe('generateGrid', () => {
  const grids = Array.from({length: 120}, () => generateGrid());
  const axes = grids.flatMap(g => [...g.rows, ...g.cols]);
  const cellsOf = (g: Grid) => g.rows.flatMap(r => g.cols.map(c => intersection(r, c)));

  it('gives every box three known answers, and some boxes are harder than others', () => {
    for (const g of grids) {
      expect([g.rows.length, g.cols.length]).toEqual([3, 3]);
      for (const answers of cellsOf(g)) {
        expect(answers.filter(isKnown).length).toBeGreaterThanOrEqual(ANSWERS_PER_CELL);
      }
      const names = cellsOf(g).map(answers => answers.filter(isFamous).length);
      const tricky = names.filter(n => n <= 1).length;
      const hard = names.filter(n => n === 0).length;
      expect(tricky).toBeGreaterThanOrEqual(TRICKY.least);
      expect(tricky).toBeLessThanOrEqual(TRICKY.most);
      expect(hard).toBeGreaterThanOrEqual(HARD.least);
      expect(hard).toBeLessThanOrEqual(HARD.most);
    }
  });

  it('can always be filled, since every box has answers of its own', () => {
    for (const g of grids) {
      const ids = cellsOf(g).map(answers => answers.filter(isKnown).map(f => f.id));
      expect(hasDisjointAssignment(ids, OWN_PER_CELL)).toBe(true);
    }
  });

  it('asks only for clubs, nations, three trophies, shirt numbers and teammates', () => {
    const kinds = new Set(axes.map(c => c.kind));
    expect([...kinds].sort()).toEqual(['club', 'honour', 'nationality', 'shirtNumber', 'teammate']);
    for (const c of axes) {
      if (c.kind === 'honour') {
        expect(['world-cup', 'champions-league', 'europa-league']).toContain(c.honour);
      }
    }
  });

  it('never fills a board with one kind, or with clubs from outside the big leagues', () => {
    for (const g of grids) {
      const all = [...g.rows, ...g.cols];
      const count = (kind: string) => all.filter(c => c.kind === kind).length;
      expect(count('honour')).toBeLessThanOrEqual(1);
      expect(count('shirtNumber')).toBeLessThanOrEqual(1);
      expect(count('teammate')).toBeLessThanOrEqual(1);
      expect(count('nationality')).toBeLessThanOrEqual(2);
      expect(all.filter(isOutsideClub).length).toBeLessThanOrEqual(2);
    }
  });

  it('has nothing from the board before', () => {
    const six = (g: Grid) => [...g.rows, ...g.cols].map(c => JSON.stringify(c));
    let last = generateGrid();
    for (let i = 0; i < 40; i++) {
      const next = generateGrid(Math.random, {avoid: [...last.rows, ...last.cols]});
      expect(six(next).filter(c => six(last).includes(c))).toEqual([]);
      last = next;
    }
  });

  it('still makes a board when the data has hardly any honours', () => {
    const snapshot = bundledSnapshot();
    hydrate({...snapshot, footballers: (snapshot.footballers ?? []).map(f => ({...f, honours: []}))});
    expect(() => generateGrid()).not.toThrow();
    hydrate(bundledSnapshot());
  });
});

describe('axisPool', () => {
  const has = (wanted: Criterion) =>
    axisPool().some(a => JSON.stringify(a.c) === JSON.stringify(wanted));

  it('has the clubs people know and leaves the rest out', () => {
    ['lazio', 'real-madrid', 'sporting', 'benfica', 'ajax', 'inter-miami', 'al-nassr', 'leicester'].forEach(clubId =>
      expect([clubId, has({kind: 'club', clubId})]).toEqual([clubId, true]),
    );
    ['trabzonspor', 'bristol-city', 'hellas-verona'].forEach(clubId =>
      expect([clubId, has({kind: 'club', clubId})]).toEqual([clubId, false]),
    );
  });

  it('only lists clubs that are in the data', () => {
    expect(axisPool().filter(a => a.c.kind === 'club')).toHaveLength(CLUB_AXES.length);
  });

  it('has the nations with enough known players', () => {
    ['Denmark', 'Ivory Coast', 'Brazil'].forEach(country =>
      expect([country, has({kind: 'nationality', country})]).toEqual([country, true]),
    );
    expect(has({kind: 'nationality', country: 'Togo'})).toBe(false);
  });

  it('is built once, and again when new data comes in', () => {
    const before = axisPool();
    expect(axisPool()).toBe(before);
    hydrate(bundledSnapshot());
    expect(axisPool()).not.toBe(before);
  });
});
