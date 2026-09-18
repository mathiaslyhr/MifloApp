/**
 * Red Card clues — the ONE true fact the faker is told about the secret player.
 *
 * Without this the faker is dealt nothing at all and has to bluff their way
 * through up to ten app questions about a player they know nothing about, while
 * every detective is looking at a portrait. One coarse fact gives them a
 * foothold without handing them the answer.
 *
 * ZERO MAINTENANCE BY CONSTRUCTION. Every clue is derived from fields that are
 * 100% populated on `Footballer` (`nationality`, `positions`, `born`, `clubs`,
 * `honours`) and recomputed on every deal, so an age band is never stale and
 * nothing here needs a per-player data entry. Preferred foot and market value
 * were considered and rejected: the dataset has neither, foot would mean hand
 * entering a field per player forever, and market value would rot in weeks.
 *
 * THE BALANCE RULE. The secret is drawn from illustrated players only
 * (`eligibleFootballerIds`), which today is ~42 players holding exactly two
 * goalkeepers. "You're told the position" would therefore NAME the player for a
 * keeper, and an exact nationality does the same for a one-off country. So a
 * clue is not picked from a fixed list — it is picked by how much of the pool it
 * leaves standing (`buildCoverage`). That suppresses "A goalkeeper" on its own
 * while only two keepers have portraits, and re-enables it on its own once more
 * do. Same mechanism is what lets the exact country ship safely: `nat:Brazil`
 * survives on today's pool, a lone Swede does not, and because the continent
 * token is emitted alongside, that player still gets "European" instead.
 *
 * ONLY POSITIVE CLAIMS. Every token asserts something TRUE of the player. In
 * particular there is no `era:retired`: many active players are end-dated in the
 * data (see the current-club fallback in scout/compare.ts), so the absence of an
 * open spell does not prove retirement. `era:active` is emitted only when a
 * spell is genuinely open, which the project treats as a present-tense claim.
 */
import {continentOf, getById, leaguesOf, LEAGUE_LABELS} from '../../data/football';
import type {Footballer, Rng} from '../../data/football';
import {ageOn} from '../scout/compare';

/**
 * A clue, as an opaque `axis:value` string. Stable across builds and stored on
 * the wire, so each device localizes it itself (same contract as the question
 * ids). Never render one raw — go through `hintLabel`.
 */
export type HintToken = string;

/**
 * The axes a clue can come from. One clue is dealt per hand, and the axis is
 * drawn uniformly among those with a surviving token: drawing uniformly across
 * raw tokens instead would over-represent leagues, because a well travelled
 * player emits one token per league they ever played in.
 */
const AXES = ['nat', 'region', 'pos', 'age', 'era', 'honour', 'league'] as const;

/** Tune the feel here. A dealt clue must leave at least this many candidates. */
export const HINT_MIN_COUNT = 5;
export const HINT_MIN_SHARE = 0.12;

/** The axis part of a token (`'nat:Brazil'` → `'nat'`). */
function axisOf(token: HintToken): string {
  return token.slice(0, token.indexOf(':'));
}

/** The value part of a token (`'nat:Brazil'` → `'Brazil'`). */
function valueOf(token: HintToken): string {
  return token.slice(token.indexOf(':') + 1);
}

/** `YYYY-MM-DD` for a Date, matching the key `ageOn` expects. */
function dateKeyOf(today: Date): string {
  const m = `${today.getMonth() + 1}`.padStart(2, '0');
  const d = `${today.getDate()}`.padStart(2, '0');
  return `${today.getFullYear()}-${m}-${d}`;
}

/** Age buckets, coarse on purpose: a clue, not a birth certificate. */
function ageToken(age: number | undefined): HintToken | null {
  if (age === undefined) {
    return null;
  }
  if (age < 25) {
    return 'age:u25';
  }
  if (age < 30) {
    return 'age:25to29';
  }
  if (age < 40) {
    return 'age:30s';
  }
  return 'age:40plus';
}

/**
 * The decade a player's career sat in, by the midpoint of their spells. Derived
 * from spell years only, so it stays true whether or not the player retired.
 */
function eraDecadeToken(f: Footballer): HintToken | null {
  const years: number[] = [];
  for (const spell of f.clubs) {
    if (spell.from !== undefined) {
      years.push(spell.from);
    }
    if (spell.to !== undefined) {
      years.push(spell.to);
    }
  }
  if (years.length === 0) {
    return null;
  }
  const mid = (Math.min(...years) + Math.max(...years)) / 2;
  // Bare decade number ('2000'), not '2000s': the suffix is language specific.
  return `era:${Math.floor(mid / 10) * 10}`;
}

/** Every clue that is TRUE of this player, across all axes. */
export function candidateTokens(f: Footballer, today: Date): HintToken[] {
  const tokens: HintToken[] = [];

  // Nationality: the exact country AND its continent. The coverage floor below
  // decides which of the two (if either) is fair to deal.
  for (const country of f.nationality) {
    tokens.push(`nat:${country}`);
    const continent = continentOf(country);
    if (continent) {
      tokens.push(`region:${continent}`);
    }
  }

  const position = f.positions[0];
  if (position) {
    tokens.push(`pos:${position}`);
  }

  const age = ageToken(ageOn(dateKeyOf(today), f.born));
  if (age) {
    tokens.push(age);
  }

  // Present-tense claim, so only ever from a genuinely open spell.
  if (f.clubs.some(spell => spell.to === undefined)) {
    tokens.push('era:active');
  }
  const decade = eraDecadeToken(f);
  if (decade) {
    tokens.push(decade);
  }

  for (const honour of f.honours) {
    tokens.push(`honour:${honour.type}`);
  }

  // Only leagues the app is willing to name (LEAGUE_LABELS), so a clue is never
  // "played in the Croatian HNL" — same rule Offside's league axis follows.
  for (const league of leaguesOf(f)) {
    if (LEAGUE_LABELS[league]) {
      tokens.push(`league:${league}`);
    }
  }

  return [...new Set(tokens)];
}

/**
 * How many of `pool` each token is true of, plus the floor a clue must clear. A
 * clue that leaves too few candidates hands the faker the answer, so this is
 * what gates every deal.
 *
 * Built once per deal and passed into `pickHint`: dealing a whole pool would
 * otherwise re-derive every player's tokens once per candidate token.
 */
export type HintCoverage = {counts: Map<HintToken, number>; floor: number};

export function buildCoverage(
  pool: readonly string[],
  today: Date = new Date(),
): HintCoverage {
  const counts = new Map<HintToken, number>();
  for (const id of pool) {
    const f = getById(id);
    if (!f) {
      continue;
    }
    for (const token of candidateTokens(f, today)) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }
  return {
    counts,
    floor: Math.max(HINT_MIN_COUNT, Math.ceil(pool.length * HINT_MIN_SHARE)),
  };
}

/**
 * The ONE clue dealt for `id`, or null when nothing clears the coverage floor
 * (a very unusual player on a small pool) — the faker then simply plays blind,
 * exactly as they did before this existed.
 */
export function pickHint(
  id: string,
  coverage: HintCoverage,
  rng: Rng = Math.random,
  today: Date = new Date(),
): HintToken | null {
  const f = getById(id);
  if (!f) {
    return null;
  }
  const survivors = candidateTokens(f, today).filter(
    token => (coverage.counts.get(token) ?? 0) >= coverage.floor,
  );
  if (survivors.length === 0) {
    return null;
  }

  // Uniform over AXES, then over that axis's survivors (see the AXES comment).
  // The exact country wins over its continent when both are fair, since it is
  // the more useful clue and the floor already proved it is not a giveaway.
  const axes = AXES.filter(axis => survivors.some(t => axisOf(t) === axis));
  const nationalityAxes = axes.filter(a => a === 'nat' || a === 'region');
  const drawable =
    nationalityAxes.length === 2
      ? axes.filter(a => a !== 'region')
      : [...axes];

  const axis = drawable[Math.floor(rng() * drawable.length)];
  const options = survivors.filter(t => axisOf(t) === axis);
  return options[Math.floor(rng() * options.length)] ?? null;
}

/**
 * The localized clue, or null for a token this build does not know about.
 *
 * That null is the forward-compatibility contract: the HOST's build decides
 * which axes exist, and a guest on an older build renders what it recognises
 * rather than crashing or printing a raw `axis:value` string.
 */
export function hintLabel(
  token: HintToken | null,
  t: (key: string, params?: Record<string, unknown>) => string,
): string | null {
  if (!token || !token.includes(':')) {
    return null;
  }
  const axis = axisOf(token);
  const value = valueOf(token);
  const key = (suffix: string) => `redCard.hint.${suffix}`;

  switch (axis) {
    // Country names are interpolated raw, matching how Offside and Cult Hero
    // already word their nationality copy.
    case 'nat':
      return t(key('nat'), {country: value});
    // Enumerated values: an unknown one means this build predates that token.
    case 'league':
      return known(t, key(`league.${value}`));
    case 'region':
      return known(t, key(`region.${value}`));
    case 'pos':
      return known(t, key(`pos.${value}`));
    case 'age':
      return known(t, key(`age.${value}`));
    case 'era':
      return value === 'active'
        ? known(t, key('era.active'))
        : t(key('era.decade'), {decade: value});
    case 'honour':
      return known(t, key(`honour.${value}`));
    default:
      return null;
  }
}

/** i18next echoes the key back when it is missing; treat that as "unknown". */
function known(
  t: (key: string, params?: Record<string, unknown>) => string,
  key: string,
): string | null {
  const label = t(key);
  return label === key ? null : label;
}
