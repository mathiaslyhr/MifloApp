/**
 * Player-picker search. Diacritic-insensitive, prefix-first ranking so typing
 * "g" surfaces Gavi/Griezmann (not "Adingra"), "o" matches "ó" (João Félix),
 * and known nicknames ("r9" → Ronaldo Nazário) are searchable.
 */
/**
 * Everything the ranking actually reads. Stated structurally rather than as
 * `Footballer` so the same ranking can run over a trimmed index — the website
 * ships a name-only player index to the browser and must rank it identically,
 * and a second copy of this ladder is a second copy that can disagree.
 */
export type SearchableFootballer = {
  id: string;
  name: string;
  fullName?: string;
  nicknames?: readonly string[];
};

/** Strip accents and lowercase, so "João"/"Müller" match plain ASCII input.
 * Curly apostrophes fold to straight ones — iOS smart punctuation types ’
 * while data mostly carries ', and "Guivarc’h" must equal "Guivarc'h".
 * NOTE: the curated Top Bins / Team sheet alias tables are pre-folded with THIS
 * function, so it must stay stable; footballer name search uses foldSearch. */
export function fold(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’ʼ]/g, "'")
    .toLowerCase()
    .trim();
}

/** Letters NFD can't decompose because they're distinct glyphs, not an ASCII
 * base + combining accent — so "yi" would miss the Turkish dotless "ı" in
 * "Yılmaz", "o" would miss "ø" in "Ødegaard". */
const ATOMIC_LETTERS: Record<string, string> = {
  ı: 'i',
  ø: 'o',
  ł: 'l',
  ß: 'ss',
  đ: 'd',
  ð: 'd',
  þ: 'th',
  æ: 'ae',
  œ: 'oe',
  ħ: 'h',
  ŋ: 'n',
  ə: 'e',
};

/** Footballer-search fold: base fold plus the atomic-letter mapping, so typing
 * "yi" finds "Yılmaz". Only the live footballer search uses this — the curated
 * Top Bins / Team sheet alias tables stay on the plain `fold`, so they keep
 * matching on older app builds without a data republish. */
export function foldSearch(s: string): string {
  return fold(s).replace(/[ıøłßđðþæœħŋə]/g, c => ATOMIC_LETTERS[c] ?? c);
}

/** A name cut into what people search for. Folding 14,000 names takes time, so it is kept. */
type Parts = {
  of: string;
  name: string;
  first: string;
  last: string;
  words: string[];
  nicks: string[];
  full: string;
};
const known = new WeakMap<SearchableFootballer, Parts>();

function partsOf(f: SearchableFootballer): Parts {
  const before = known.get(f);
  if (before?.of === f.name) {
    return before;
  }
  const name = foldSearch(f.name);
  const words = name.split(/[\s-]+/);
  // The id ('van Dijk, Virgil') knows where the surname starts.
  const filed = foldSearch(f.id.split(',')[0]);
  const last = name.endsWith(` ${filed}`) ? filed : words[words.length - 1];
  const parts = {
    of: f.name,
    name,
    first: name === last ? '' : name.slice(0, -last.length).trim(),
    last,
    words,
    nicks: (f.nicknames ?? []).map(foldSearch),
    full: f.fullName ? foldSearch(f.fullName) : '',
  };
  known.set(f, parts);
  return parts;
}

/**
 * Relevance of a footballer to a folded query, higher = better. 0 = no match.
 *  5 the first name, the surname, the whole name or a nickname is just that
 *  4 one of them starts with it
 *  3 every word typed starts a word of the name, in any order ("silva th")
 *  2 the same in the full name · 1 somewhere inside.
 * First names and surnames count the same.
 */
export function scoreFootballer(f: SearchableFootballer, q: string): number {
  if (!q) {
    return 0;
  }
  const {name, first, last, words, nicks, full} = partsOf(f);
  const whole = [name, first, last, ...nicks];
  if (whole.includes(q)) {
    return 5;
  }
  if (whole.some(part => part.startsWith(q))) {
    return 4;
  }
  const typed = q.split(/[\s-]+/);
  const starts = (among: string[]) => typed.every(t => among.some(w => w.startsWith(t)));
  if (starts(words)) {
    return 3;
  }
  if (full && starts(full.split(/[\s-]+/))) {
    return 2;
  }
  return name.includes(q) || full.includes(q) || nicks.some(n => n.includes(q)) ? 1 : 0;
}

/** Whether a word starts with what was typed, give or take `slips` wrong letters. */
function nearly(typed: string, word: string, slips: number): boolean {
  let row = Array.from({length: word.length + 1}, (_, i) => i);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= word.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (typed[i - 1] === word[j - 1] ? 0 : 1));
    }
    if (Math.min(...next) > slips) {
      return false;
    }
    row = next;
  }
  return Math.min(...row) <= slips;
}

/** Spelling slips are only looked for when hardly anybody matches. */
const FEW = 3;
/** One slip in a short word, two in a long one. */
const slipsIn = (word: string) => (word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0);

/**
 * Ranked, deduped search over `pool`, excluding `usedIds`. The best fit comes
 * first. Among equally good ones, those whose surname fits and those whose first
 * name does take turns, each in alphabetical order, so "er" shows both Eriksen and
 * Eric. With hardly any hits it also takes names spelled nearly like it. Nothing
 * is said about who is famous. Returns at most `limit` entries.
 */
export function searchPlayers<T extends SearchableFootballer>(
  pool: readonly T[],
  rawQuery: string,
  usedIds: readonly string[] = [],
  limit = 60,
): T[] {
  const q = foldSearch(rawQuery);
  if (!q) {
    return [];
  }
  const used = new Set(usedIds);
  const free = pool.filter(f => !used.has(f.id));
  const byName = (a: T, b: T) =>
    partsOf(a).last.localeCompare(partsOf(b).last) || partsOf(a).first.localeCompare(partsOf(b).first);

  const tiers: T[][] = [[], [], [], [], [], []];
  free.forEach(f => tiers[scoreFootballer(f, q)].push(f));
  const out: T[] = [];
  for (let score = 5; score > 0 && out.length < limit; score--) {
    const tier = tiers[score].sort(byName);
    const surname = tier.filter(f => partsOf(f).last.startsWith(q));
    const others = tier.filter(f => !partsOf(f).last.startsWith(q));
    for (let i = 0; i < Math.max(surname.length, others.length); i++) {
      out.push(...surname.slice(i, i + 1), ...others.slice(i, i + 1));
    }
  }

  const typed = q.split(/[\s-]+/);
  if (out.length < FEW && typed.some(t => slipsIn(t) > 0)) {
    const near = tiers[0].filter(f =>
      typed.every(t => partsOf(f).words.some(w => nearly(t, w, slipsIn(t)))),
    );
    out.push(...near.sort(byName));
  }
  return out.slice(0, limit);
}
