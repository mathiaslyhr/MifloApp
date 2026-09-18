import {
  buildCoverage,
  candidateTokens,
  hintLabel,
  pickHint,
  HINT_MIN_COUNT,
} from '../hints';
import {eligibleFootballerIds} from '../engine';
import {getById} from '../../../data/football';
import type {Footballer} from '../../../data/football';
import en from '../../../core/i18n/en.json';
import da from '../../../core/i18n/da.json';

/** A fixed "today" so age bands don't drift as the suite ages. */
const TODAY = new Date('2026-08-26T12:00:00Z');

const POOL = eligibleFootballerIds();
const COVERAGE = buildCoverage(POOL, TODAY);

/** Deterministic-ish sampler: walks every branch pickHint could take. */
function everyHintFor(id: string): Set<string> {
  const seen = new Set<string>();
  for (let i = 0; i < 200; i++) {
    const hint = pickHint(id, COVERAGE, () => (i % 20) / 20, TODAY);
    if (hint) {
      seen.add(hint);
    }
  }
  return seen;
}

function player(id: string): Footballer {
  const f = getById(id);
  if (!f) {
    throw new Error(`missing fixture player ${id}`);
  }
  return f;
}

describe('candidateTokens', () => {
  it('only ever asserts positive claims, never retirement', () => {
    for (const id of POOL) {
      const tokens = candidateTokens(player(id), TODAY);
      expect(tokens).not.toContain('era:retired');
    }
  });

  it('claims era:active only from a genuinely open club spell', () => {
    // The dataset end-dates plenty of ACTIVE players, so an open spell is the
    // only thing that licenses a present-tense claim.
    for (const id of POOL) {
      const f = player(id);
      const open = f.clubs.some(spell => spell.to === undefined);
      expect(candidateTokens(f, TODAY).includes('era:active')).toBe(open);
    }
  });

  it('emits the exact country AND its continent, so the floor can choose', () => {
    const messi = player('Messi, Lionel');
    const tokens = candidateTokens(messi, TODAY);
    expect(tokens).toContain('nat:Argentina');
    expect(tokens).toContain('region:South America');
  });

  it('buckets age from `born`, recomputed against the given day', () => {
    const messi = player('Messi, Lionel'); // born 1987-06-24
    expect(candidateTokens(messi, TODAY)).toContain('age:30s');
    // Five years on he has aged out of the band, with no data edit anywhere.
    const later = new Date('2031-08-26T12:00:00Z');
    expect(candidateTokens(messi, later)).toContain('age:40plus');
  });
});

describe('pickHint coverage floor', () => {
  it('never deals a clue that leaves fewer than the floor of candidates', () => {
    for (const id of POOL) {
      for (const hint of everyHintFor(id)) {
        expect(COVERAGE.counts.get(hint) ?? 0).toBeGreaterThanOrEqual(
          COVERAGE.floor,
        );
      }
    }
  });

  it('holds the floor at or above HINT_MIN_COUNT', () => {
    expect(COVERAGE.floor).toBeGreaterThanOrEqual(HINT_MIN_COUNT);
  });

  it('suppresses the keeper clue while only a couple of keepers are illustrated', () => {
    // THE regression this whole mechanism exists for: with 2 illustrated
    // goalkeepers, "A goalkeeper" would all but name the player. Nothing
    // hardcodes GK — it is suppressed purely because its bucket is tiny, and it
    // comes back on its own once enough keepers have portraits.
    const keepers = POOL.filter(id => player(id).positions[0] === 'GK');
    if (keepers.length >= COVERAGE.floor) {
      return; // The pool grew; the clue is fair now and the guard is moot.
    }
    for (const id of keepers) {
      expect(everyHintFor(id)).not.toContain('pos:GK');
    }
  });

  it('falls back to the continent when a one-off nationality is too narrow', () => {
    for (const id of POOL) {
      const f = player(id);
      for (const country of f.nationality) {
        const nat = `nat:${country}`;
        if ((COVERAGE.counts.get(nat) ?? 0) < COVERAGE.floor) {
          expect(everyHintFor(id)).not.toContain(nat);
        }
      }
    }
  });

  it('gives every eligible player either a fair clue or a clean null', () => {
    for (const id of POOL) {
      const hint = pickHint(id, COVERAGE, () => 0.5, TODAY);
      expect(hint === null || hint.includes(':')).toBe(true);
    }
  });

  it('returns null rather than a giveaway when nothing clears the floor', () => {
    const lonely = buildCoverage(['Messi, Lionel'], TODAY);
    expect(pickHint('Messi, Lionel', lonely, () => 0.5, TODAY)).toBeNull();
  });

  it('is deterministic for a given rng', () => {
    const id = POOL[0];
    const a = pickHint(id, COVERAGE, () => 0.3, TODAY);
    const b = pickHint(id, COVERAGE, () => 0.3, TODAY);
    expect(a).toBe(b);
  });

  it('draws by axis, so a well travelled player is not all league clues', () => {
    // Uniform over raw tokens would bury the other axes under one token per
    // league played in.
    const travelled = POOL.map(player).sort(
      (a, b) => b.clubs.length - a.clubs.length,
    )[0];
    const dealt = [...everyHintFor(travelled.id)];
    const leagueClues = dealt.filter(h => h.startsWith('league:'));
    expect(dealt.length).toBeGreaterThan(leagueClues.length);
  });
});

describe('hintLabel', () => {
  // Stand-in for i18next, which echoes the key back when it is missing.
  const t = (key: string, params?: Record<string, unknown>) => {
    const table: Record<string, string> = {
      'redCard.hint.pos.FW': 'A forward',
      'redCard.hint.age.30s': 'In their 30s',
      'redCard.hint.region.South America': 'From South America',
      'redCard.hint.era.active': 'Still playing',
      'redCard.hint.honour.world-cup': 'Has won the World Cup',
      'redCard.hint.league.premier-league': 'Has played in the Premier League',
    };
    if (key === 'redCard.hint.nat') {
      return `From ${params?.country}`;
    }
    if (key === 'redCard.hint.era.decade') {
      return `Played mostly in the ${params?.decade}s`;
    }
    return table[key] ?? key;
  };

  it('localizes each axis', () => {
    expect(hintLabel('pos:FW', t)).toBe('A forward');
    expect(hintLabel('age:30s', t)).toBe('In their 30s');
    expect(hintLabel('region:South America', t)).toBe('From South America');
    expect(hintLabel('era:active', t)).toBe('Still playing');
    expect(hintLabel('era:2000', t)).toBe('Played mostly in the 2000s');
    expect(hintLabel('honour:world-cup', t)).toBe('Has won the World Cup');
    expect(hintLabel('nat:Brazil', t)).toBe('From Brazil');
    expect(hintLabel('league:premier-league', t)).toBe(
      'Has played in the Premier League',
    );
  });

  it('returns null for a token this build does not know', () => {
    // The forward-compat contract: the HOST's build picks the axes, so a guest
    // on an older build must render nothing rather than a raw token.
    expect(hintLabel('foot:left', t)).toBeNull();
    expect(hintLabel('pos:SW', t)).toBeNull();
    expect(hintLabel('league:croatian-hnl', t)).toBeNull();
    expect(hintLabel('', t)).toBeNull();
    expect(hintLabel(null, t)).toBeNull();
    expect(hintLabel('nonsense', t)).toBeNull();
  });
});

describe('copy coverage', () => {
  /** Resolve a dotted key against a real translation file, i18next style. */
  function lookup(bundle: unknown, key: string): string | undefined {
    let node: unknown = bundle;
    for (const part of key.split('.')) {
      if (typeof node !== 'object' || node === null) {
        return undefined;
      }
      node = (node as Record<string, unknown>)[part];
    }
    return typeof node === 'string' ? node : undefined;
  }

  function translator(bundle: unknown) {
    return (key: string, params?: Record<string, unknown>) => {
      const raw = lookup(bundle, key);
      if (raw === undefined) {
        return key; // what i18next does, and what `hintLabel` reads as unknown
      }
      return raw.replace(/{{(\w+)}}/g, (_, name) => String(params?.[name] ?? ''));
    };
  }

  // The clue is dealt by the HOST and rendered by every device, so a token with
  // no string behind it would silently blank the faker's card. This is the guard
  // that a new axis (or a new league slug in the dataset) ships with its copy.
  it.each([
    ['en', en],
    ['da', da],
  ])('has a string for every token today\'s pool can deal (%s)', (_lang, bundle) => {
    const t = translator(bundle);
    for (const id of POOL) {
      for (const token of candidateTokens(player(id), TODAY)) {
        expect({token, label: hintLabel(token, t)}).toEqual({
          token,
          label: expect.any(String),
        });
      }
    }
  });
});
