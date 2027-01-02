/**
 * What may stand on a Hattrick board. The dataset knows far more clubs and
 * players than anyone can guess, so the board is picked from what people know:
 * clubs from the five big leagues, well known ones from everywhere else, nations
 * with enough famous players, three trophies, shirt numbers and teammates.
 *
 * Only known players count when a board is made. Every player still counts as
 * an answer, so knowing someone rare is never wrong.
 */
import {
  derivedFromData,
  FOOTBALLERS,
  getById,
  getClub,
  matches,
  type Criterion,
  type Footballer,
  type Rng,
} from '../../data/football';
import {famePrior} from '../cult-hero/famePrior';
import {ICONS, STARS, starPower} from '../cult-hero/stars';
import {PLAYER_AVATARS} from './assets/playerAvatars';

/** Clubs people think of first. They come up a little more than the others. */
const BIG_CLUBS = [
  'arsenal', 'chelsea', 'liverpool', 'man-city', 'man-utd', 'tottenham',
  'atletico-madrid', 'barcelona', 'real-madrid',
  'ac-milan', 'inter', 'juventus', 'napoli', 'roma',
  'bayern', 'dortmund', 'leverkusen',
  'psg', 'marseille', 'monaco',
];

/** The rest of the five big leagues. */
const LEAGUE_CLUBS = [
  'aston-villa', 'bournemouth', 'brighton', 'crystal-palace', 'everton', 'fulham',
  'leeds', 'newcastle', 'nottingham-forest', 'sunderland', 'west-ham', 'wolves',
  'athletic-bilbao', 'celta-vigo', 'real-betis', 'real-sociedad', 'sevilla',
  'valencia', 'villarreal', 'espanyol', 'getafe', 'girona',
  'atalanta', 'bologna', 'fiorentina', 'genoa', 'lazio', 'parma', 'torino', 'udinese',
  'eintracht-frankfurt', 'hamburg', 'hoffenheim', 'monchengladbach', 'rb-leipzig',
  'vfb-stuttgart', 'werder-bremen', 'wolfsburg',
  'lens', 'lille', 'lyon', 'nice', 'rennes',
];

/**
 * The rest of the world, and clubs that have dropped out of the big leagues but
 * had many players you remember, like Leicester. At most two on a board.
 */
const OUTSIDE_CLUBS = [
  'ajax', 'psv', 'feyenoord', 'benfica', 'porto', 'sporting',
  'celtic', 'galatasaray', 'fenerbahce', 'besiktas',
  'inter-miami', 'al-nassr', 'al-hilal', 'al-ittihad',
  'boca-juniors', 'river-plate', 'santos', 'flamengo', 'sao-paulo', 'corinthians', 'gremio',
  'leicester', 'southampton', 'schalke', 'sampdoria', 'palermo', 'deportivo', 'malaga',
  'rangers', 'anderlecht', 'club-brugge', 'salzburg', 'copenhagen',
  'olympiacos', 'dinamo-zagreb', 'shakhtar', 'zenit', 'la-galaxy',
];

export const CLUB_AXES = [...BIG_CLUBS, ...LEAGUE_CLUBS, ...OUTSIDE_CLUBS];

const TROPHIES = ['world-cup', 'champions-league', 'europa-league'] as const;

const SHIRT_NUMBERS = [7, 8, 9, 10, 11] as const;

/** Players with many known teammates. Ids match the dataset ("Surname, First"). */
const TEAMMATES = [
  'Messi, Lionel', 'Ronaldo, Cristiano', 'Xavi', 'Iniesta, Andrés',
  'Busquets, Sergio', 'Ramos, Sergio', 'Modrić, Luka', 'Benzema, Karim',
  'Neymar', 'Suárez, Luis', 'Ibrahimović, Zlatan', 'Lampard, Frank',
  'Gerrard, Steven', 'De Bruyne, Kevin', 'Kroos, Toni', 'Müller, Thomas',
  'Buffon, Gianluigi', 'Totti, Francesco', 'Pirlo, Andrea', 'Maldini, Paolo',
  'Lewandowski, Robert', 'Cancelo, João', 'Lukaku, Romelu', 'Kovačić, Mateo',
  'Sterling, Raheem', 'Di María, Ángel', 'Félix, João', 'Gündoğan, İlkay',
  'Aubameyang, Pierre-Emerick', 'Courtois, Thibaut', 'Sánchez, Alexis',
  'Silva, Thiago', 'Fàbregas, Cesc', 'Pogba, Paul', 'Hakimi, Achraf',
  'Rüdiger, Antonio', 'Walker, Kyle',
];

/** A nation needs this many known players, so Ivory Coast is in and Togo is not. */
const NATION_MIN = 12;

/**
 * The axis a board is built around. Without it the widest axes win every time,
 * and Inter Miami, Lazio or Denmark would hardly ever come up.
 */
export function pickSeed(pool: readonly Axis[], rng: Rng): Axis {
  const x = rng();
  const from = pool.filter(({c}) =>
    x < 0.3
      ? isOutsideClub(c)
      : x < 0.65
        ? c.kind === 'nationality'
        : c.kind === 'club' && !isOutsideClub(c),
  );
  return from[Math.floor(rng() * from.length)] ?? pool[0];
}

export const isOutsideClub = (c: Criterion): boolean =>
  c.kind === 'club' && OUTSIDE_CLUBS.includes(c.clubId);

/** The best known of all time, whenever they played. */
const isLegend = (f: Footballer): boolean => ICONS.has(f.id) || STARS.has(f.id);

/** Young enough that people have seen them play. */
const isRecent = (f: Footballer): boolean => Number(f.born.slice(0, 4)) >= 1968;

/** Someone a football fan can come up with. */
export const isKnown = (f: Footballer): boolean =>
  isLegend(f) || (!f.tags?.includes('deep-cut') && isRecent(f) && famePrior(f) >= 10);

/** Someone nearly everybody knows. */
export const isFamous = (f: Footballer): boolean =>
  isLegend(f) || (isKnown(f) && starPower(f) >= 10);

/** `ids` are the known players it fits. `weight` is how often it comes up. */
export type Axis = {c: Criterion; ids: Set<string>; weight: number};

function buildAxes(): Axis[] {
  const known = FOOTBALLERS.filter(isKnown);
  const axis = (c: Criterion, weight: number): Axis => ({
    c,
    ids: new Set(known.filter(f => matches(f, c)).map(f => f.id)),
    weight,
  });
  const clubs = (ids: readonly string[], weight: number) =>
    ids.filter(id => getClub(id)).map(clubId => axis({kind: 'club', clubId}, weight));

  const nations = [...new Set(known.flatMap(f => f.nationality))]
    .map(country => axis({kind: 'nationality', country}, 2))
    .filter(a => a.ids.size >= NATION_MIN);

  return [
    ...clubs(BIG_CLUBS, 2),
    ...clubs(LEAGUE_CLUBS, 1.6),
    ...clubs(OUTSIDE_CLUBS, 1.6),
    ...nations,
    ...TROPHIES.map(honour => axis({kind: 'honour', honour}, 3)),
    ...SHIRT_NUMBERS.map(number => axis({kind: 'shirtNumber', number}, 1.5)),
    ...TEAMMATES.filter(id => getById(id) && PLAYER_AVATARS[id] != null).map(playerId =>
      axis({kind: 'teammate', playerId}, 0.6),
    ),
  ];
}

/** Built once, and again when new data has come in. */
export const axisPool = derivedFromData(buildAxes);

/** Ids of the players nearly everybody knows. */
export const famousIds = derivedFromData(
  () => new Set(FOOTBALLERS.filter(isFamous).map(f => f.id)),
);
