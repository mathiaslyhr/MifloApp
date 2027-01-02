/**
 * Makes the 3×3 board: three rows and three columns where every box can be
 * answered. What may stand on it is in axes.ts. Also the labels for an axis.
 */
import {
  getById,
  getClub,
  getManagerById,
  HONOUR_LABELS,
  POSITION_LABELS,
  type Criterion,
  type Rng,
} from '../../data/football';
import {axisPool, famousIds, isOutsideClub, pickSeed, type Axis} from './axes';

const LEAGUE_LABELS: Record<string, string> = {
  'premier-league': 'Premier League',
  'la-liga': 'La Liga',
  'serie-a': 'Serie A',
  bundesliga: 'Bundesliga',
  'ligue-1': 'Ligue 1',
};

const TAG_LABELS: Record<string, string> = {
  legends: 'Legends',
  'current-stars': 'Current stars',
};

// ---------------------------------------------------------------- short labels
// The grid axis chips are tiny, so long names ("Manchester United") wrap to two
// lines and look broken. These maps give every axis criterion a 3-letter code
// (MUN, ESP, …) for the grid ONLY — picker/search still shows `criterionLabel`.

/** Club id → 3-letter code (the crest is shown alongside it). */
const CLUB_SHORT: Record<string, string> = {
  'man-city': 'MCI', 'man-utd': 'MUN', arsenal: 'ARS', chelsea: 'CHE',
  liverpool: 'LIV', tottenham: 'TOT', 'aston-villa': 'AVA', everton: 'EVE',
  newcastle: 'NEW', 'west-ham': 'WHU', leicester: 'LEI', leeds: 'LEE',
  wolves: 'WOL', southampton: 'SOU', qpr: 'QPR', fulham: 'FUL', barnsley: 'BNS',
  'real-madrid': 'RMA', barcelona: 'BAR', 'atletico-madrid': 'ATM', sevilla: 'SEV',
  valencia: 'VAL', villarreal: 'VIL', 'real-sociedad': 'RSO', 'real-betis': 'BET',
  juventus: 'JUV', inter: 'INT', 'ac-milan': 'ACM', napoli: 'NAP', roma: 'ROM',
  lazio: 'LAZ', fiorentina: 'FIO', atalanta: 'ATA', bologna: 'BOL',
  bayern: 'BAY', dortmund: 'BVB', leverkusen: 'LEV', schalke: 'SCH',
  'rb-leipzig': 'RBL', wolfsburg: 'WOB', monchengladbach: 'BMG',
  psg: 'PSG', monaco: 'AMO', marseille: 'MRS', lyon: 'LYO', lille: 'LIL',
  rennes: 'REN', 'paris-fc': 'PFC',
  'inter-miami': 'MIA', lafc: 'LAF', 'la-galaxy': 'LAG', vancouver: 'VAN',
  'al-nassr': 'NAS', 'al-hilal': 'HIL', 'al-ittihad': 'ITT', 'al-qadsiah': 'QAD',
  'al-ahli': 'AHL', sporting: 'SCP', benfica: 'BEN', porto: 'FCP', ajax: 'AJA',
  santos: 'SAN', fluminense: 'FLU', flamengo: 'FLA', palmeiras: 'PAL',
  'boca-juniors': 'BOC', 'river-plate': 'RIV', 'rosario-central': 'ROS',
  monterrey: 'MTY', galatasaray: 'GAL', besiktas: 'BES', fenerbahce: 'FEN',
  celtic: 'CEL',
  'nottingham-forest': 'NFO', 'crystal-palace': 'CRY', bournemouth: 'BOU',
  burnley: 'BUR', brentford: 'BRE', 'werder-bremen': 'WER', psv: 'PSV',
  feyenoord: 'FEY', genoa: 'GEN', nice: 'NIC', 'club-brugge': 'BRU',
  'club-america': 'AME', guadalajara: 'GDL', tigres: 'TIG',
  'cruz-azul': 'CAZ', pumas: 'PUM', pachuca: 'PAC', toluca: 'TOL',
  'real-mallorca': 'MLL', brighton: 'BHA', anderlecht: 'AND', twente: 'TWE',
  girona: 'GIR', 'eintracht-frankfurt': 'EIN', 'vfb-stuttgart': 'VFB',
  freiburg: 'FRE', parma: 'PMA', genk: 'GNK', lens: 'LEN',
  montpellier: 'MTP', 'al-sadd': 'SAD', 'al-duhail': 'DUH', reims: 'REI',
  'athletic-bilbao': 'ATH', torino: 'TOR', nantes: 'NAN', 'al-ahly': 'AHY',
  'mamelodi-sundowns': 'SDW', toulouse: 'TOU', metz: 'MET', lorient: 'LOR',
  empoli: 'EMP', udinese: 'UDI', trabzonspor: 'TRA', sunderland: 'SUN',
  'bristol-city': 'BRC', 'union-sg': 'USG', basel: 'BAS',
  getafe: 'GET', como: 'COM', internacional: 'INL', botafogo: 'BOT',
  watford: 'WAT', cagliari: 'CAG', 'hertha-berlin': 'HER', 'west-brom': 'WBA',
  hoffenheim: 'HOF', 'union-berlin': 'UNB', mainz: 'MAI', 'az-alkmaar': 'AZA',
  lecce: 'LEC', sampdoria: 'SAM', 'hellas-verona': 'VER', 'sheffield-united': 'SHU',
  salzburg: 'SAL', 'dinamo-zagreb': 'DZG', midtjylland: 'FCM', copenhagen: 'FCK',
  shakhtar: 'SHK', 'dynamo-kyiv': 'DYK', ferencvaros: 'FER', olympiacos: 'OLY',
  augsburg: 'AUG', spezia: 'SPE', norwich: 'NCI', 'al-shabab': 'SHB',
  gremio: 'GRM', hamburg: 'HSV', blackburn: 'BLA',
  'celta-vigo': 'CLV', corinthians: 'COR',
  stoke: 'STO', bolton: 'BOW', kaiserslautern: 'KAI',
  'saint-etienne': 'STE', elche: 'ELC', cannes: 'ACA',
  'orlando-city': 'ORL',
  deportivo: 'DEP', koln: 'KOE', brondby: 'BIF', 'aek-athens': 'AEK',
  ipswich: 'IPS', 'sao-paulo': 'SPF', zenit: 'ZEN', rangers: 'RFC', malaga: 'MGA',
  palermo: 'PMO', espanyol: 'ESP',
};

/** Country → short 3-letter code (a flag is shown alongside it). */
const NATION_SHORT: Record<string, string> = {
  Algeria: 'ALG', Angola: 'ANG', Argentina: 'ARG', Armenia: 'ARM', Australia: 'AUS',
  Austria: 'AUT', Belarus: 'BLR', Belgium: 'BEL', Bolivia: 'BOL', 'Bosnia and Herzegovina': 'BIH',
  Brazil: 'BRA', Bulgaria: 'BUL', 'Burkina Faso': 'BFA', Cameroon: 'CMR', Canada: 'CAN',
  'Cape Verde': 'CPV', Chile: 'CHI', China: 'CHN', Colombia: 'COL', 'Costa Rica': 'CRC',
  Croatia: 'CRO', Curacao: 'CUW', 'Czech Republic': 'CZE', 'DR Congo': 'COD', Denmark: 'DEN',
  Ecuador: 'ECU', Egypt: 'EGY', England: 'ENG', 'Equatorial Guinea': 'EQG', Finland: 'FIN',
  France: 'FRA', Gabon: 'GAB', Georgia: 'GEO', Germany: 'GER', Ghana: 'GHA', Greece: 'GRE',
  Guinea: 'GUI', Honduras: 'HON', Hungary: 'HUN', Iceland: 'ISL', 'Ivory Coast': 'CIV',
  Iran: 'IRN', Iraq: 'IRQ', Ireland: 'IRL', Israel: 'ISR', Italy: 'ITA', Jamaica: 'JAM',
  Japan: 'JPN', Jordan: 'JOR', Kosovo: 'KOS', Liberia: 'LBR', Mali: 'MLI', Mexico: 'MEX', Montenegro: 'MNE',
  Morocco: 'MAR', Netherlands: 'NED', 'New Zealand': 'NZL', Nigeria: 'NGA',
  'North Macedonia': 'MKD', Gambia: 'GAM', Mozambique: 'MOZ', 'Sierra Leone': 'SLE', Uganda: 'UGA', 'Northern Ireland': 'NIR', Norway: 'NOR', Panama: 'PAN',
  Paraguay: 'PAR', Peru: 'PER', Poland: 'POL', Portugal: 'POR', Qatar: 'QAT', Romania: 'ROU',
  Russia: 'RUS', 'Saudi Arabia': 'KSA', Scotland: 'SCO', Senegal: 'SEN', Serbia: 'SRB',
  Slovakia: 'SVK', Slovenia: 'SVN', 'South Africa': 'RSA', 'South Korea': 'KOR', Spain: 'ESP',
  Sweden: 'SWE', Switzerland: 'SUI', Togo: 'TOG', 'Trinidad and Tobago': 'TRI', Tunisia: 'TUN',
  Turkey: 'TUR', Ukraine: 'UKR', 'United Arab Emirates': 'UAE', Uruguay: 'URU', USA: 'USA',
  Uzbekistan: 'UZB', Venezuela: 'VEN', Wales: 'WAL', Zambia: 'ZAM', Zimbabwe: 'ZIM',
  Albania: 'ALB', Andorra: 'AND', Azerbaijan: 'AZE', Barbados: 'BRB',
  Benin: 'BEN', Burundi: 'BDI', 'Central African Republic': 'CTA', Comoros: 'COM',
  Congo: 'CGO', Cyprus: 'CYP', 'Dominican Republic': 'DOM', 'El Salvador': 'SLV',
  Eritrea: 'ERI', Estonia: 'EST', 'Faroe Islands': 'FRO', Fiji: 'FIJ',
  Gibraltar: 'GIB', Grenada: 'GRN', Guatemala: 'GUA', 'Guinea-Bissau': 'GNB',
  Guyana: 'GUY', Haiti: 'HAI', India: 'IND', Indonesia: 'IDN',
  Kazakhstan: 'KAZ', Kenya: 'KEN', Kuwait: 'KUW', Latvia: 'LVA',
  Lebanon: 'LBN', Libya: 'LBY', Lithuania: 'LTU', Luxembourg: 'LUX',
  Madagascar: 'MAD', Malaysia: 'MAS', Malta: 'MLT', Mauritania: 'MTN',
  Moldova: 'MDA', Namibia: 'NAM', 'New Caledonia': 'NCL', Niger: 'NIG',
  'North Korea': 'PRK', Oman: 'OMA', Pakistan: 'PAK', Palestine: 'PLE',
  Philippines: 'PHI', 'Puerto Rico': 'PUR', Rwanda: 'RWA', 'Saint Lucia': 'LCA',
  'San Marino': 'SMR', Somalia: 'SOM', 'South Sudan': 'SSD', Suriname: 'SUR',
  Syria: 'SYR', Tajikistan: 'TJK', Tanzania: 'TAN', Thailand: 'THA',
  Vietnam: 'VIE', Yemen: 'YEM',
};

const HONOUR_SHORT: Record<string, string> = {
  'champions-league': 'UCL', 'europa-league': 'UEL', 'world-cup': 'World',
  'european-championship': 'Euros', 'league-title': 'League title', 'domestic-cup': 'Domestic cup',
  'ballon-dor': 'Best player', 'golden-boot': 'Golden Boot', 'copa-america': 'Copa',
  'player-of-the-season': 'POTS',
};

const LEAGUE_SHORT: Record<string, string> = {
  'premier-league': 'PL', 'la-liga': 'La Liga', 'serie-a': 'Serie A',
  bundesliga: 'Bundes.', 'ligue-1': 'Ligue 1',
};

const TAG_SHORT: Record<string, string> = {legends: 'Legends', 'current-stars': 'Stars'};

/** Player's display name for a teammate axis, e.g. 'Lionel Messi'. */
function teammateName(playerId: string): string {
  return getById(playerId)?.name ?? playerId;
}

/** Manager's display name for a managed-by axis, e.g. 'Pep Guardiola'. */
function managerName(managerId: string): string {
  return getManagerById(managerId)?.name ?? managerId;
}

/** Full human label for an axis chip — used by the picker/search. */
export function criterionLabel(c: Criterion): string {
  switch (c.kind) {
    case 'club':
      return getClub(c.clubId)?.name ?? c.clubId;
    case 'league':
      return LEAGUE_LABELS[c.league] ?? c.league;
    case 'nationality':
      return c.country;
    case 'position':
      return POSITION_LABELS[c.position];
    case 'honour':
      return HONOUR_LABELS[c.honour];
    case 'tag':
      return TAG_LABELS[c.tag] ?? c.tag;
    case 'shirtNumber':
      return `No. ${c.number}`;
    case 'teammate':
      return `Played with ${teammateName(c.playerId)}`;
    case 'topLeagues':
      return `Played in ${c.count}+ top-5 leagues`;
    case 'leagueTitle':
      return `${LEAGUE_LABELS[c.league] ?? c.league} winner`;
    case 'treble':
      return 'Treble winner';
    case 'bornDecade':
      return `Born in the ${c.decade}s`;
    case 'oneClub':
      return 'One-club player';
    case 'honourYear':
      return `${HONOUR_LABELS[c.honour]} ${c.year}`;
    case 'playedInCountry':
      return `Played in ${c.country}`;
    case 'continent':
      return c.continent;
    case 'managedBy':
      return `Played under ${managerName(c.managerId)}`;
  }
}

/**
 * The bare value noun for a criterion — the blank in "Has played for ___" /
 * "Has won the ___". Used by the in-game legend to explain each cell of the
 * current grid in plain language (see `legend.meaning.*`). Positions are
 * lowercased so they read naturally mid-sentence ("plays as a defender").
 */
export function criterionValue(c: Criterion): string {
  switch (c.kind) {
    case 'nationality':
      return c.country;
    case 'club':
      return getClub(c.clubId)?.name ?? c.clubId;
    case 'honour':
      return HONOUR_LABELS[c.honour];
    case 'teammate':
      return teammateName(c.playerId);
    case 'league':
      return LEAGUE_LABELS[c.league] ?? c.league;
    case 'position':
      return POSITION_LABELS[c.position].toLowerCase();
    case 'shirtNumber':
      return String(c.number);
    case 'topLeagues':
      return String(c.count);
    case 'tag':
      return TAG_LABELS[c.tag] ?? c.tag;
    case 'leagueTitle':
      return LEAGUE_LABELS[c.league] ?? c.league;
    case 'treble':
      return 'treble';
    case 'bornDecade':
      return `${c.decade}s`;
    case 'oneClub':
      return 'one club';
    case 'honourYear':
      return `${HONOUR_LABELS[c.honour]} (${c.year})`;
    case 'playedInCountry':
      return c.country;
    case 'continent':
      return c.continent;
    case 'managedBy':
      return managerName(c.managerId);
  }
}

/** Compact code (MUN, ESP, UCL, …) for the tiny grid axis chips. */
export function criterionShortLabel(c: Criterion): string {
  switch (c.kind) {
    case 'club':
      return CLUB_SHORT[c.clubId] ?? getClub(c.clubId)?.name ?? c.clubId;
    case 'league':
      return LEAGUE_SHORT[c.league] ?? LEAGUE_LABELS[c.league] ?? c.league;
    case 'nationality':
      return NATION_SHORT[c.country] ?? c.country;
    case 'position':
      return POSITION_LABELS[c.position];
    case 'honour':
      return HONOUR_SHORT[c.honour] ?? HONOUR_LABELS[c.honour];
    case 'tag':
      return TAG_SHORT[c.tag] ?? TAG_LABELS[c.tag] ?? c.tag;
    case 'shirtNumber':
      return `#${c.number}`;
    case 'teammate':
      // The portrait already identifies the player; the box just needs the axis
      // kind. "Teammate" is shorter than "Played with", so it always fits.
      return 'Teammate';
    case 'topLeagues':
      return `${c.count}+ Top5`;
    case 'leagueTitle':
      return LEAGUE_SHORT[c.league] ?? LEAGUE_LABELS[c.league] ?? c.league;
    case 'treble':
      return 'Treble';
    case 'bornDecade':
      return `${String(c.decade).slice(2)}s`;
    case 'oneClub':
      return '1 club';
    case 'honourYear':
      return `${HONOUR_SHORT[c.honour] ?? HONOUR_LABELS[c.honour]} ${c.year}`;
    case 'playedInCountry':
      return NATION_SHORT[c.country] ?? c.country;
    case 'continent':
      return c.continent;
    case 'managedBy':
      return managerName(c.managerId);
  }
}

export type Grid = {rows: Criterion[]; cols: Criterion[]};

/**
 * True iff every cell can be assigned `demand` footballers with no footballer
 * assigned to more than one cell. Per-cell counts alone aren't enough: a game
 * never lets a footballer be reused, so a player who is the answer to several
 * cells only actually covers one of them. Kuhn's augmenting-path matching over
 * cell-slots (each cell repeated `demand` times) vs footballer ids.
 */
export function hasDisjointAssignment(
  cellIds: readonly (readonly string[])[],
  demand: number,
): boolean {
  const owner = new Map<string, number>(); // footballer id -> slot
  const augment = (slot: number, seen: Set<string>): boolean => {
    for (const id of cellIds[Math.floor(slot / demand)]) {
      if (seen.has(id)) {
        continue;
      }
      seen.add(id);
      const current = owner.get(id);
      if (current === undefined || augment(current, seen)) {
        owner.set(id, slot);
        return true;
      }
    }
    return false;
  };
  for (let slot = 0; slot < cellIds.length * demand; slot++) {
    if (!augment(slot, new Set())) {
      return false;
    }
  }
  return true;
}

/**
 * Order-independent fingerprint of a grid's axes (rows/cols swap and any
 * within-axis reorder produce the same signature, since they yield the same
 * puzzle).
 */
export function gridSignature(g: Grid): string {
  const rows = g.rows.map(c => JSON.stringify(c)).sort().join('|');
  const cols = g.cols.map(c => JSON.stringify(c)).sort().join('|');
  return rows < cols ? `${rows}//${cols}` : `${cols}//${rows}`;
}

/**
 * Max cells a single footballer may be a valid answer for, across the 9-cell
 * grid. Stops "every box fits Zlatan" boards where one superstar solves most of
 * the grid — those feel repetitive and trivial.
 */
const MAX_SUPERSTAR_CELLS = 3;

/** Largest number of cells any single player satisfies. */
function peakPlayerCoverage(cells: readonly (readonly string[])[]): number {
  const perPlayer = new Map<string, number>();
  cells.forEach(ids => ids.forEach(id => perPlayer.set(id, (perPlayer.get(id) ?? 0) + 1)));
  return Math.max(0, ...perPlayer.values());
}

/** Every box has this many known answers. */
export const ANSWERS_PER_CELL = 3;

/** And this many are its own, however the other boxes are filled. */
export const OWN_PER_CELL = 2;

/** At most this many of a kind on a whole board, so no board is all the same. */
const KIND_CAP: Partial<Record<Criterion['kind'], number>> = {
  nationality: 2,
  teammate: 1,
  shirtNumber: 1,
  honour: 1,
};

/**
 * How hard a board is. A box is tricky when at most one of its answers is a name
 * nearly everybody knows, and hard when none is. Both kinds are on every board,
 * and so are boxes anyone can answer.
 */
export const TRICKY = {least: 4, most: 6} as const;
export const HARD = {least: 1, most: 3} as const;

const within = (n: number, {least, most}: {least: number; most: number}) => n >= least && n <= most;

/** A notch harder than what comes to mind at once, and never hopeless. */
export function isWellBalanced(
  cells: readonly (readonly string[])[],
  famous: ReadonlySet<string>,
): boolean {
  const names = cells.map(ids => ids.filter(id => famous.has(id)).length);
  return (
    within(names.filter(n => n <= 1).length, TRICKY) && within(names.filter(n => n === 0).length, HARD)
  );
}

/**
 * Trophies fit so many players that they would be on most boards. This is how
 * many may have one at all.
 */
const TROPHY_BOARDS = 0.4;

/** The pool in random order, where a heavier axis tends to come sooner. */
function draw(pool: readonly Axis[], rng: Rng): Axis[] {
  return pool
    .map(axis => ({axis, key: -Math.log(1 - rng()) / axis.weight}))
    .sort((a, b) => a.key - b.key)
    .map(({axis}) => axis);
}

const shared = (a: Axis, b: Axis): string[] => {
  const [small, big] = a.ids.size < b.ids.size ? [a.ids, b.ids] : [b.ids, a.ids];
  return [...small].filter(id => big.has(id));
};

/** Take three axes in order that fit the caps and `fits`. Counts into `used`. */
function takeThree(
  from: readonly Axis[],
  used: Map<string, number>,
  fits: (axis: Axis) => boolean,
): Axis[] {
  const taken: Axis[] = [];
  for (const axis of from) {
    if (taken.length === 3) {
      break;
    }
    const kind = isOutsideClub(axis.c) ? 'outside' : axis.c.kind;
    const cap = kind === 'outside' ? 2 : KIND_CAP[kind] ?? Infinity;
    if ((used.get(kind) ?? 0) < cap && fits(axis)) {
      used.set(kind, (used.get(kind) ?? 0) + 1);
      taken.push(axis);
    }
  }
  return taken;
}

/**
 * A new board. Every box has three known answers, some boxes are harder than
 * others (see `isWellBalanced`), and no single player fits more than three.
 * Nothing in `avoid` is on it: the six of the board before, so two in a row are
 * never alike. They may come back on the one after.
 */
export function generateGrid(
  rng: Rng = Math.random,
  opts: {avoid?: readonly Criterion[]} = {},
): Grid {
  const last = new Set(opts.avoid?.map(c => JSON.stringify(c)));
  const pool = axisPool().filter(axis => !last.has(JSON.stringify(axis.c)));
  const famous = famousIds();
  const trophy = rng() < TROPHY_BOARDS;
  // Should new data ever make that impossible, a plainer board beats none.
  for (const wanted of [ANSWERS_PER_CELL, 2, 1]) {
    let seed = pickSeed(pool, rng);
    for (let i = 1; i <= 4000; i++) {
      if (i % 80 === 0) {
        seed = pickSeed(pool, rng);
      }
      const order = [seed, ...draw(pool, rng).filter(axis => axis !== seed && (trophy || axis.c.kind !== 'honour'))];
      const used = new Map<string, number>();
      const rows = takeThree(order, used, () => true);
      const cols = takeThree(
        order,
        used,
        axis => !rows.includes(axis) && rows.every(r => shared(r, axis).length >= wanted),
      );
      if (cols.length < 3) {
        continue;
      }
      // Row by row, as in the engine.
      const cells = rows.flatMap(r => cols.map(c => shared(r, c)));
      const grid = {rows: rows.map(r => r.c), cols: cols.map(c => c.c)};
      if (
        hasDisjointAssignment(cells, Math.min(wanted, OWN_PER_CELL)) &&
        (wanted < ANSWERS_PER_CELL ||
          (isWellBalanced(cells, famous) &&
            peakPlayerCoverage(cells) <= MAX_SUPERSTAR_CELLS))
      ) {
        // Either way round, so the seed is not always in a row.
        return rng() < 0.5 ? grid : {rows: grid.cols, cols: grid.rows};
      }
    }
  }
  throw new Error('Could not generate a solvable hattrick grid');
}
