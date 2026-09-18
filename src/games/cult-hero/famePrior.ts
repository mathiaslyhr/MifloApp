/**
 * The fame prior — Cult Hero's cold-start answer to "who counts as obvious?".
 *
 * Answers are ultimately scored against real pick counts aggregated across all
 * games (see the 0018/0052 migrations), but a brand-new prompt has no history.
 * So the host ships, per prompt, its eligible players with pseudo-counts.
 * Under Pointless rules those come from `contextFame`: worldwide star power
 * (stars.ts) scaled by how strongly the player belongs to THIS question, so
 * the same name costs a lot for one club and little for another. Normalized
 * so the average player carries PSEUDO_PER_PLAYER pseudo-picks: heavy enough
 * for sensible day-one scores, light enough that real games reshape it.
 *
 * `famePrior` (the context-free editorial score) stays as it was: Scout's
 * notability floor reads it.
 *
 * Everything recomputes from the live dataset on each call (no module cache),
 * so an OTA hydrate is always respected.
 */
import {
  find,
  getClub,
  leaguesOf,
  type ClubSpell,
  type Criterion,
  type Footballer,
  type HonourType,
} from '../../data/football';
import {parsePromptKey} from './prompts';
import {starPower} from './stars';
import {PSEUDO_PER_PLAYER} from './types';

/** How loudly each honour type signals fame. */
const HONOUR_WEIGHT: Record<HonourType, number> = {
  'ballon-dor': 6,
  'world-cup': 5,
  'champions-league': 4,
  'european-championship': 3,
  'copa-america': 3,
  'league-title': 2,
  'europa-league': 2,
  'golden-boot': 2,
  'player-of-the-season': 1,
  'domestic-cup': 1,
};

const HONOUR_CAP = 24;
const APPS_CAP = 6;
const TOP5_LEAGUES = new Set([
  'premier-league',
  'la-liga',
  'serie-a',
  'bundesliga',
  'ligue-1',
]);

/** A player's editorial fame score, 1 (unknown) to ~43 (all-time great). */
export function famePrior(f: Footballer): number {
  let honourPoints = 0;
  for (const h of f.honours) {
    const times = Math.max(1, h.count ?? h.years?.length ?? 1);
    honourPoints += HONOUR_WEIGHT[h.type] * times;
  }
  honourPoints = Math.min(HONOUR_CAP, honourPoints);

  const apps = f.clubs.reduce((sum, spell) => sum + (spell.appearances ?? 0), 0);
  const appsPoints = Math.min(APPS_CAP, Math.floor(apps / 100));

  const top5 = leaguesOf(f).filter(l => TOP5_LEAGUES.has(l)).length;
  const leaguePoints = 2 * Math.min(3, top5);

  const tags = f.tags ?? [];
  const tagPoints =
    (tags.includes('legends') ? 8 : 0) + (tags.includes('current-stars') ? 4 : 0);

  return 1 + honourPoints + appsPoints + leaguePoints + tagPoints;
}

/** Honours won with a national team — never credited to a club spell. */
const INTERNATIONAL = new Set<HonourType>([
  'world-cup',
  'european-championship',
  'copa-america',
]);

/** A current player is as familiar as someone five seasons in. */
const CURRENT_SQUAD_TENURE = 5;

/** How a player relates to a club or league prompt. */
type Association = {
  /** 0.2 (a forgotten cameo) to 1 (plays there now). */
  strength: number;
  /** Seasons there (loans count half). */
  tenure: number;
};

/**
 * Pointless-style fame is judged per question: how strongly a player belongs
 * to THIS club or league. Past spells earn it from their length (five
 * seasons is a full association) plus the honours won during them, so
 * Ronaldo is Real Madrid first, Manchester United second and Sporting barely
 * at all, while a star who just signed somewhere counts in full there,
 * because everyone knows where he plays now.
 */
function association(
  f: Footballer,
  inContext: (s: ClubSpell) => boolean,
): Association {
  const now = new Date().getFullYear();
  const spells = f.clubs.filter(inContext);
  const years = (s: ClubSpell) => {
    const from = s.from ?? now;
    return Math.max(1, (s.to ?? now) - from) * (s.loan ? 0.5 : 1);
  };
  const tenure = spells.reduce((sum, s) => sum + years(s), 0);
  if (spells.some(s => s.to === undefined && !s.loan)) {
    // Today's squad is common knowledge: count it as an established spell.
    return {strength: 1, tenure: Math.max(tenure, CURRENT_SQUAD_TENURE)};
  }

  // Season-end years, so a title in `year` belongs to the spell with
  // from < year <= to (a summer signing's first trophy lands a year later).
  const during = (year: number) =>
    spells.some(
      s => (s.from === undefined || year > s.from) && year <= (s.to ?? now),
    );
  let hon = 0;
  for (const h of f.honours) {
    if (INTERNATIONAL.has(h.type)) {
      continue;
    }
    if (h.clubId !== undefined) {
      if (spells.some(s => s.clubId === h.clubId)) {
        hon += HONOUR_WEIGHT[h.type] * Math.max(1, h.count ?? h.years?.length ?? 1);
      }
      continue;
    }
    for (const year of h.years ?? []) {
      if (during(year)) {
        hon += HONOUR_WEIGHT[h.type];
      }
    }
  }
  const a = 0.2 + 0.5 * Math.min(tenure / 5, 1) + 0.3 * Math.min(hon / 40, 1);
  return {strength: Math.min(0.95, Math.max(0.2, a)), tenure};
}

/**
 * A long servant is a known name at his own club even without star power
 * (Carrick at United): this much fame per season beyond the first, capped.
 */
const SERVANT_PER_SEASON = 1.5;
const SERVANT_CAP = 15;

function inContextFame(g: number, {strength, tenure}: Association): number {
  const servant = Math.min(
    SERVANT_CAP,
    SERVANT_PER_SEASON * Math.max(0, tenure - 1),
  );
  return 1 + (g - 1) * strength + servant;
}

/**
 * How obvious a player is as an answer to one prompt: worldwide star power
 * (see stars.ts), scaled by how strongly the player belongs to the prompt's
 * club, league or honour. Nationality needs no scaling (a nation's stars are
 * its stars).
 */
export function contextFame(f: Footballer, criterion: Criterion): number {
  const g = starPower(f);
  switch (criterion.kind) {
    case 'club':
      return inContextFame(
        g,
        association(f, s => s.clubId === criterion.clubId),
      );
    case 'league':
      return inContextFame(
        g,
        association(f, s => getClub(s.clubId)?.league === criterion.league),
      );
    case 'honour': {
      const h = f.honours.find(x => x.type === criterion.honour);
      const times = h ? Math.max(1, h.count ?? h.years?.length ?? 1) : 1;
      return g * Math.min(1, 0.85 + 0.15 * times);
    }
    default:
      return g;
  }
}

/**
 * Spreads the stars from the long tail: the prior is contextFame raised to
 * this power, so the question's top names land in the 90s while a true cult
 * pick can reach 0 points.
 */
export const FAME_EXPONENT = 1.2;

/** One eligible player with their pseudo-count, as shipped to the server. */
export type EligibleEntry = {id: string; w: number};

/**
 * Fame priors normalized into pseudo-counts summing to PSEUDO_PER_PLAYER per
 * player, rounded to 2 decimals (jsonb-friendly, still strictly positive).
 * With a criterion the priors are judged in that question's context.
 */
export function normalizePriors(
  players: readonly Footballer[],
  criterion?: Criterion,
): EligibleEntry[] {
  const priors = players.map(f =>
    criterion ? contextFame(f, criterion) ** FAME_EXPONENT : famePrior(f),
  );
  const sum = priors.reduce((s, p) => s + p, 0);
  const total = PSEUDO_PER_PLAYER * players.length;
  return players.map((f, i) => ({
    id: f.id,
    w: Math.max(0.01, Math.round((total * priors[i] * 100) / sum) / 100),
  }));
}

/** The host's start payload: each prompt's eligible set with its priors. */
export type PromptPayload = {key: string; eligible: EligibleEntry[]};

export function buildPromptPayloads(keys: string[]): PromptPayload[] {
  return keys.map(key => {
    const criterion = parsePromptKey(key);
    return {
      key,
      eligible: criterion ? normalizePriors(find([criterion]), criterion) : [],
    };
  });
}
