/**
 * Structural integrity of the expanded football dataset. These guard the SHAPE
 * of the data (broken references, malformed honours, too-thin pools) — they do
 * NOT and cannot verify factual accuracy (that a player really won X). Factual
 * curation is a manual discipline; see footballers.ts.
 */
import {
  buildQuestions,
  countMatchingQuestions,
  usedFootballers,
} from '../../../games/quiz/questions';
import {CLUBS, getClub} from '../clubs';
import {MANAGERS} from '../managers';
import {all, byCategory} from '../repository';
import type {Rng} from '../repository';
import type {Footballer} from '../types';
import {FLAG_IMAGES} from '../../../games/hattrick/assets/flags.generated';
import {LOGO_IMAGES} from '../../../games/hattrick/assets/logos.generated';
// Art-source maps drive the OTA path: a country/club not bundled in THIS binary
// can still ship its flag/crest over the air, but only if publish can FETCH it —
// i.e. it has a flagcdn ISO / footylogos slug entry. See scripts/lib/art.mjs.
import {COUNTRY_ISO, CLUB_SLUG, STAGED_LOGOS} from '../../../../scripts/lib/art-sources';

/** Every dataset country must have a flag either bundled here or fetchable OTA. */
const hasFlagSource = (country: string): boolean =>
  FLAG_IMAGES[country] !== undefined || COUNTRY_ISO[country] !== undefined;

/** Every club must have a crest either bundled here or (for OTA) an explicit
 * footylogos slug or a staged PNG (publish fails if the file is missing). The
 * slugify() fallback is unverifiable without a network fetch, so it does not
 * count: a not-yet-bundled club needs a real entry. */
const hasCrestSource = (clubId: string): boolean =>
  LOGO_IMAGES[clubId] !== undefined ||
  CLUB_SLUG[clubId] !== undefined ||
  STAGED_LOGOS.includes(clubId);

/** Leagues the data is allowed to use — a typo like "seria-a" must fail here. */
const KNOWN_LEAGUES = new Set([
  'premier-league', 'la-liga', 'serie-a', 'bundesliga', 'ligue-1', 'mls',
  'saudi-pro-league', 'primeira-liga', 'eredivisie', 'brasileirao',
  'liga-argentina', 'liga-mx', 'super-lig', 'scottish-premiership',
  'championship', 'belgian-pro-league', 'qatar-stars-league',
  'egyptian-premier-league', 'south-african-league', 'swiss-super-league',
  'austrian-bundesliga', 'croatian-hnl', 'danish-superliga', 'ukrainian-league',
  'hungarian-league', 'greek-super-league', 'israeli-premier-league',
  'ecuadorian-serie-a', 'russian-league', 'chinese-super-league', 'uae-pro-league', 'chilean-primera',
  'serbian-superliga', 'spanish-segunda', 'colombian-liga', 'cypriot-league',
  'polish-ekstraklasa', 'j1-league', 'serie-b', 'czech-liga', 'ligue-2',
  '2-bundesliga', 'a-league', 'allsvenskan', 'botola',
  'bulgarian-league', 'eliteserien', 'k-league', 'league-one',
  'paraguayan-primera', 'persian-gulf-league', 'romanian-liga', 'slovak-league',
  'slovenian-league', 'tunisian-ligue', 'uruguayan-primera',
]);

/** Deterministic RNG (mulberry32) so freshness/sampling is reproducible. */
function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('referential integrity', () => {
  it('every footballer id is unique', () => {
    const ids = all().map(f => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('played runs are ordered half-years inside their spell', () => {
    const bad: string[] = [];
    for (const f of all()) {
      for (const { played, clubId, from = 0, to } of f.clubs) {
        if (!played) {
          continue;
        }
        const ok =
          played.every(
            (t, i) => Number.isInteger(t * 2) && t >= (played[i - 1] ?? from),
          ) &&
          (played.length % 2 === 0 || to === undefined) &&
          (played.length === 0 ||
            played[played.length - 1] <= (to ?? Infinity) + 0.5);
        if (!ok) {
          bad.push(`${f.id} @ ${clubId}: ${played}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('every footballer display name is unique', () => {
    // Quiz answers and search resolve players by display name — a duplicate
    // (e.g. two Ronaldo Nazário entries) makes questions ambiguous.
    const names = all().map(f => f.name);
    const dupes = names.filter((n, i) => names.indexOf(n) !== i);
    expect(dupes).toEqual([]);
  });

  it('no player appears twice under different ids', () => {
    // 'Son Heung-min' vs 'Son, Heung-min' once slipped past the display-name
    // check because the word order differed. Same person = same name tokens
    // (accent-folded, order-insensitive) + same birthdate; the daily games
    // must never be able to feature one player as two entries.
    const person = (name: string, born: string) =>
      `${name
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, ' ')
        .split(/\s+/)
        .filter(Boolean)
        .sort()
        .join(' ')}|${born}`;
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    for (const f of all()) {
      const key = person(f.name, f.born);
      const other = seen.get(key);
      if (other !== undefined) {
        dupes.push(`'${other}' and '${f.id}'`);
      }
      seen.set(key, f.id);
    }
    expect(dupes).toEqual([]);
  });

  it('no player is a name-subset of a compatriot with the same career', () => {
    // 'Anguissa, Frank' vs 'Zambo Anguissa, Frank' slipped past the
    // equal-tokens check above because one spelling carries an extra word.
    // When every token of one player's name appears in a same-nationality
    // player's name, that may be one person added twice. With 14,000 players
    // plenty of real people share a name ('Danilo', 'Álvaro González'), so the
    // name alone no longer proves it: the pair must also share a birth date, or
    // be born within a year of each other and overlap at a club. Before adding
    // a player, search footballers.ts for the surname — if a similar entry
    // exists, extend it instead of adding a new one.
    const tokens = (name: string) =>
      new Set(
        name
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9 ]/g, ' ')
          .split(/\s+/)
          .filter(t => t && !/^\d+$/.test(t)),
      );
    // Verified distinct people who genuinely share a name. Only add a pair
    // here after confirming different birth dates and careers.
    const distinctNamesakes = new Set<string>([
      // Diego Ribas (playmaker) vs the goalkeeper: together at Atlético + Flamengo.
      "'Diego' and 'Alves, Diego'",
      // Two midfield/forward internationals, team-mates at Ulsan and Jeonbuk.
      "'Lee, Ho' and 'Lee, Keun-ho'",
      // Born 1992 and 1993, different careers, both at the Gothenburg clubs.
      "'Ohlsson, Sebastian' and 'Ohlsson, Sebastian (1993)'",
      "'Ohlsson, Sebastian (1993)' and 'Ohlsson, Sebastian'",
      // Rodrigo Taddei vs Rodrigo (born October 1980), both ex-Palmeiras.
      "'Rodrigo (1980)' and 'Taddei, Rodrigo'",
    ]);
    const players = all().map(f => ({f, t: tokens(f.name)}));
    // Only players sharing a token can be subsets — index by token, not n².
    const byToken = new Map<string, typeof players>();
    for (const p of players) {
      for (const t of p.t) {
        byToken.set(t, [...(byToken.get(t) ?? []), p]);
      }
    }
    const sameClubSameTime = (a: Footballer, b: Footballer) =>
      a.clubs.some(x =>
        b.clubs.some(
          y =>
            x.clubId === y.clubId &&
            (x.from ?? 0) <= (y.to ?? 9999) &&
            (y.from ?? 0) <= (x.to ?? 9999),
        ),
      );
    const dupes = new Set<string>();
    for (const a of players) {
      const rarest = [...a.t]
        .map(t => byToken.get(t)!)
        .sort((x, y) => x.length - y.length)[0];
      for (const b of rarest ?? []) {
        if (a === b || ![...a.t].every(t => b.t.has(t))) {
          continue;
        }
        if (!a.f.nationality.some(n => b.f.nationality.includes(n))) {
          continue;
        }
        const years = Math.abs(
          Number(a.f.born.slice(0, 4)) - Number(b.f.born.slice(0, 4)),
        );
        const samePerson =
          a.f.born === b.f.born || (years <= 1 && sameClubSameTime(a.f, b.f));
        const pair = `'${a.f.id}' and '${b.f.id}'`;
        if (samePerson && !distinctNamesakes.has(pair)) {
          dupes.add(pair);
        }
      }
    }
    expect([...dupes]).toEqual([]);
  });

  it('every referenced clubId exists in CLUBS', () => {
    for (const f of all()) {
      for (const spell of f.clubs) {
        expect(getClub(spell.clubId)).toBeDefined();
      }
    }
  });

  it('no club spell ends before it starts', () => {
    for (const f of all()) {
      for (const spell of f.clubs) {
        if (spell.from !== undefined && spell.to !== undefined) {
          expect(spell.to).toBeGreaterThanOrEqual(spell.from);
        }
      }
    }
  });

  it('every season stat references a real club and a club the player had', () => {
    for (const f of all()) {
      const ownClubs = new Set(f.clubs.map(s => s.clubId));
      for (const stat of f.seasonStats ?? []) {
        expect(getClub(stat.clubId)).toBeDefined();
        expect(ownClubs.has(stat.clubId)).toBe(true);
      }
    }
  });

  it('season stat tallies are sane (0–60 goals/assists, 0–60 apps)', () => {
    for (const f of all()) {
      for (const stat of f.seasonStats ?? []) {
        for (const n of [stat.goals, stat.assists, stat.appearances]) {
          if (n !== undefined) {
            expect(n).toBeGreaterThanOrEqual(0);
            expect(n).toBeLessThanOrEqual(60);
          }
        }
      }
    }
  });
});

describe('club + shape integrity', () => {
  it('every club id is unique', () => {
    const ids = CLUBS.map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every club display name is unique (accent-folded)', () => {
    // Two ids for one club put the same club twice in every club type-ahead
    // (the Gladbach dupe). Before adding a club, search clubs.ts for the
    // name and its short forms — if it exists, reuse that id.
    const key = (n: string) =>
      n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const names = CLUBS.map(c => key(c.name));
    const dupes = names.filter((n, i) => names.indexOf(n) !== i);
    expect(dupes).toEqual([]);
  });

  it('every club league is a known league', () => {
    for (const c of CLUBS) {
      expect(KNOWN_LEAGUES.has(c.league)).toBe(true);
    }
  });

  it('every footballer has a nationality, position and club', () => {
    for (const f of all()) {
      expect(f.nationality.length).toBeGreaterThanOrEqual(1);
      expect(f.positions.length).toBeGreaterThanOrEqual(1);
      expect(f.clubs.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('every footballer has a valid date of birth (drives the Scout Age column)', () => {
    const invalid: string[] = [];
    for (const f of all()) {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f.born);
      if (!m) {
        invalid.push(`${f.id}: ${f.born}`);
        continue;
      }
      const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
      const date = new Date(Date.UTC(y, mo - 1, d));
      // A rolled-over Date (e.g. Feb 30 → Mar 2) means the day/month is invalid.
      const real =
        date.getUTCFullYear() === y &&
        date.getUTCMonth() === mo - 1 &&
        date.getUTCDate() === d;
      // 1890 floor: the Top Bins answer legends reach back to the 1890s
      // (Harry Chambers, Joe Spence); they are retired so the Scout Age
      // column never surfaces them as a daily answer.
      if (!real || y < 1890 || y > 2012) {
        invalid.push(`${f.id}: ${f.born}`);
      }
    }
    expect(invalid).toEqual([]);
  });
});

describe('every criterion has a real image asset', () => {
  // Guarantees a new nation/club can't ship without a way to GET its flag/crest
  // — either bundled here (npm run assets:flags && assets:logos) or, for an
  // over-the-air add, a flagcdn/footylogos source publish can upload. The
  // publish script then actually fetches + uploads any not-yet-bundled art.
  it('every nationality + club country has a flag source (bundled or OTA)', () => {
    const countries = new Set<string>();
    for (const f of all()) for (const n of f.nationality) countries.add(n);
    for (const c of CLUBS) countries.add(c.country);
    const missing = [...countries].filter(c => !hasFlagSource(c));
    expect(missing).toEqual([]);
  });

  it('every club a footballer played for has a crest source (bundled or OTA)', () => {
    const usedClubIds = new Set<string>();
    for (const f of all()) for (const s of f.clubs) usedClubIds.add(s.clubId);
    const missing = [...usedClubIds].filter(id => !hasCrestSource(id));
    expect(missing).toEqual([]);
  });
});

describe('manager integrity', () => {
  // Managers drive the Offside "managed by" axis and the Top Bins manager
  // type-ahead (where nationality[0] renders a flag), so a typo'd club id or
  // an unflagged country degrades a game silently rather than failing loudly.
  it('every manager id is unique', () => {
    const ids = MANAGERS.map(m => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('managers stay sorted by id', () => {
    const ids = MANAGERS.map(m => m.id);
    const sorted = [...ids].sort((a, b) =>
      a.localeCompare(b, 'en', {sensitivity: 'base'}),
    );
    expect(ids).toEqual(sorted);
  });

  it('every manager club spell references a real club', () => {
    for (const manager of MANAGERS) {
      for (const spell of manager.spells) {
        if ('clubId' in spell && spell.clubId) {
          expect(getClub(spell.clubId)).toBeDefined();
        }
      }
    }
  });

  it('every manager nationality and national-team spell has a flag source', () => {
    const missing: string[] = [];
    for (const manager of MANAGERS) {
      for (const country of manager.nationality) {
        if (!hasFlagSource(country)) missing.push(`${manager.id}:${country}`);
      }
      for (const spell of manager.spells) {
        if ('country' in spell && spell.country && !hasFlagSource(spell.country)) {
          missing.push(`${manager.id}:${spell.country}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('no manager spell ends before it starts', () => {
    for (const manager of MANAGERS) {
      for (const spell of manager.spells) {
        if (spell.to !== undefined && spell.from !== undefined) {
          expect(spell.to).toBeGreaterThanOrEqual(spell.from);
        }
      }
    }
  });

  // The bug this batch fixed: with only 16 managers, ~71% of the Top Bins
  // manager type-ahead was itself a correct answer, so any pick scored.
  it('the manager pool is deep enough to hide a list of answers', () => {
    expect(MANAGERS.length).toBeGreaterThanOrEqual(80);
  });
});

describe('honour integrity', () => {
  it('every Ballon d\'Or honour lists years matching its count', () => {
    for (const f of all()) {
      for (const h of f.honours) {
        if (h.type === 'ballon-dor') {
          expect(h.years).toBeDefined();
          expect(h.years!.length).toBe(h.count);
        }
      }
    }
  });

  it('any honour years never exceed its count', () => {
    for (const f of all()) {
      for (const h of f.honours) {
        if (h.years && h.count !== undefined) {
          expect(h.years.length).toBeLessThanOrEqual(h.count);
        }
      }
    }
  });

  it('has at least 4 distinct Ballon d\'Or winners with years (ballonDorYear needs them)', () => {
    const winners = all().filter(f =>
      f.honours.some(h => h.type === 'ballon-dor' && (h.years?.length ?? 0) > 0),
    );
    expect(winners.length).toBeGreaterThanOrEqual(4);
  });
});

describe('category pools are deep enough', () => {
  // [topic, min footballers, min generatable questions]
  const cases: [string, number, number][] = [
    ['premier-league', 15, 40],
    ['la-liga', 15, 40],
    ['serie-a', 12, 35],
    ['bundesliga', 8, 20],
    ['ligue-1', 8, 20],
    ['champions-league', 20, 40],
    ['world-cup', 15, 40],
    ['ballon-dor', 12, 40],
    ['current-stars', 12, 40],
    ['legends', 25, 60],
  ];

  it.each(cases)('%s has a deep pool', (topic, minPlayers, minQuestions) => {
    expect(byCategory(topic).length).toBeGreaterThanOrEqual(minPlayers);
    expect(countMatchingQuestions([topic])).toBeGreaterThanOrEqual(minQuestions);
  });

  it('the "all" pool dwarfs a single game', () => {
    expect(countMatchingQuestions(['all'])).toBeGreaterThanOrEqual(120);
  });

  it('the new data dimensions are actually populated', () => {
    const currentStars = all().filter(f => (f.tags ?? []).includes('current-stars'));
    expect(currentStars.length).toBeGreaterThanOrEqual(12);
    const withSeasonStats = all().filter(f => (f.seasonStats ?? []).length > 0);
    expect(withSeasonStats.length).toBeGreaterThanOrEqual(5);
  });
});

describe('three back-to-back rounds stay full and fresh', () => {
  it('builds 20 → exclude → 20 → exclude → 20, all full', () => {
    const rng = seededRng(42);
    const exclude = new Set<string>();
    for (let round = 0; round < 3; round++) {
      const qs = buildQuestions(['all'], 20, {rng, exclude});
      expect(qs).toHaveLength(20);
      for (const id of usedFootballers(qs)) {
        exclude.add(id);
      }
    }
  });
});
