/**
 * Cult Hero star tiers — the names people say first. Pointless scoring needs
 * to know who is OBVIOUS, and the dataset can't tell: honours and the broad
 * 'legends' tag rank a decorated full-back level with Mbappé. So the obvious
 * names are curated here and `starPower` layers a capped honours signal on
 * top. A tier only lifts a player; the question's context (see
 * `contextFame` in famePrior.ts) still decides how obvious he is for THIS
 * club, league or honour.
 *
 * Ids must exist in the dataset (a test enforces it); ids are permanent, so
 * this list never goes stale by rename. Danish names are weighted for the
 * app's home audience.
 */
import type {Footballer, HonourType} from '../../data/football';

/** Household names — the first answers anyone gives. */
export const ICONS: ReadonlySet<string> = new Set([
  'Messi, Lionel',
  'Ronaldo, Cristiano',
  'Ronaldo',
  'Zidane, Zinédine',
  'Maradona, Diego',
  'Pelé',
  'Ronaldinho',
  'Beckham, David',
  'Henry, Thierry',
  'Mbappé, Kylian',
  'Haaland, Erling',
  'Neymar',
  'Ibrahimović, Zlatan',
  'Kaká',
  'Lewandowski, Robert',
  'Salah, Mohamed',
  'De Bruyne, Kevin',
  'Modrić, Luka',
  'Benzema, Karim',
  'Suárez, Luis',
  'Rooney, Wayne',
  'Gerrard, Steven',
  'Lampard, Frank',
  'Xavi',
  'Iniesta, Andrés',
  'Buffon, Gianluigi',
  'Maldini, Paolo',
  'Totti, Francesco',
  'Del Piero, Alessandro',
  'Pirlo, Andrea',
  'Cruyff, Johan',
  'Beckenbauer, Franz',
  'van Basten, Marco',
  'Figo, Luís',
  'Raúl',
  'Casillas, Iker',
  'Ramos, Sergio',
  'Drogba, Didier',
  'Kane, Harry',
  'Bellingham, Jude',
  'Vinícius Júnior',
  'Yamal, Lamine',
  'Cantona, Eric',
  'Giggs, Ryan',
  'Kroos, Toni',
  'Bale, Gareth',
  'Hazard, Eden',
  'van Dijk, Virgil',
  'Neuer, Manuel',
  'Agüero, Sergio',
  'Platini, Michel',
  'Roberto Carlos',
  'Puskás, Ferenc',
  'Eusébio',
  'Di Stéfano, Alfredo',
  'Laudrup, Michael',
  'Schmeichel, Peter',
  'Eriksen, Christian',
]);

/** Well-known names — obvious to most fans, a notch below the icons. */
export const STARS: ReadonlySet<string> = new Set([
  'Pogba, Paul',
  'Griezmann, Antoine',
  'Puyol, Carles',
  "Eto'o, Samuel",
  'Shevchenko, Andriy',
  'Müller, Thomas',
  'Robben, Arjen',
  'Ribéry, Franck',
  'Scholes, Paul',
  'Bergkamp, Dennis',
  'Owen, Michael',
  'Shearer, Alan',
  'Busquets, Sergio',
  'Son, Heung-min',
  'Batistuta, Gabriel',
  'Baggio, Roberto',
  'Nesta, Alessandro',
  'Cannavaro, Fabio',
  'Cafu',
  'Rivaldo',
  'Romário',
  'Klose, Miroslav',
  'Lahm, Philipp',
  'Nedvěd, Pavel',
  'Vieira, Patrick',
  'Terry, John',
  'Ferdinand, Rio',
  'Tevez, Carlos',
  'Di María, Ángel',
  'Mané, Sadio',
  'Alisson',
  'Courtois, Thibaut',
  'Lukaku, Romelu',
  'Saka, Bukayo',
  'Foden, Phil',
  'Rashford, Marcus',
  'Pedri',
  "Kanté, N'Golo",
  'Kimmich, Joshua',
  'Musiala, Jamal',
  'Wirtz, Florian',
  'Kvaratskhelia, Khvicha',
  'Osimhen, Victor',
  'Martínez, Lautaro',
  'Ødegaard, Martin',
  'Dembélé, Ousmane',
  'Keane, Roy',
  'Solskjær, Ole Gunnar',
  'Gullit, Ruud',
  'Rijkaard, Frank',
  'Seedorf, Clarence',
  'van Nistelrooy, Ruud',
  'Fàbregas, Cesc',
  'Torres, Fernando',
  'Villa, David',
  'Hierro, Fernando',
  'Guardiola, Pep',
  'Lineker, Gary',
  'Cole, Ashley',
  'Makélélé, Claude',
  'Marcelo',
  'Palmer, Cole',
  'Rice, Declan',
  'Dalglish, Kenny',
  'Charlton, Bobby',
  'Best, George',
  'Müller, Gerd',
  'Rummenigge, Karl-Heinz',
  'Matthäus, Lothar',
  'Kahn, Oliver',
  'Zola, Gianfranco',
  'Weah, George',
  'Okocha, Jay-Jay',
  'Forlán, Diego',
  'Cavani, Edinson',
  'Sánchez, Alexis',
  'Hakimi, Achraf',
  'Mahrez, Riyad',
  'Stoichkov, Hristo',
  'Hagi, Gheorghe',
  'Vardy, Jamie',
  'Kompany, Vincent',
  'Silva, David',
  'Fernandes, Bruno',
  'Gyökeres, Viktor',
  'Isak, Alexander',
  'Dias, Rúben',
  'Sneijder, Wesley',
  'Adriano',
  'Zanetti, Javier',
  'Chiellini, Giorgio',
  'Higuaín, Gonzalo',
  'Dybala, Paulo',
  'Deschamps, Didier',
  'Papin, Jean-Pierre',
  'Larsson, Henrik',
  'Kluivert, Patrick',
  'Davids, Edgar',
  'Stam, Jaap',
  'van Persie, Robin',
  'Čech, Petr',
  'Oblak, Jan',
  'Donnarumma, Gianluigi',
  'ter Stegen, Marc-André',
  'Casemiro',
  'Valverde, Federico',
  'Rodri',
  'Alonso, Xabi',
  'Touré, Yaya',
  'Gündoğan, İlkay',
  'Lloris, Hugo',
  'Varane, Raphaël',
  'Laudrup, Brian',
  'Schmeichel, Kasper',
  'Højlund, Rasmus',
  'Kjær, Simon',
  'Poulsen, Yussuf',
  'Tomasson, Jon Dahl',
  'Bendtner, Niklas',
  'Højbjerg, Pierre-Emile',
  'Elkjær, Preben',
]);

const ICON_POINTS = 45;
const STAR_POINTS = 22;

/** Per-win weight and cap for the honours that make a name recognisable. */
const HONOUR_FAME: Partial<Record<HonourType, [number, number]>> = {
  'ballon-dor': [6, 18],
  'world-cup': [4, 8],
  'european-championship': [3, 6],
  'copa-america': [3, 6],
  'champions-league': [2, 8],
  'golden-boot': [2, 6],
  'player-of-the-season': [1, 3],
  'league-title': [0.5, 4],
  'domestic-cup': [0.25, 2],
};
/** Honours alone never lift an unlisted player past the star tier. */
const HONOURS_CAP = 20;

/**
 * How recognisable a player is worldwide, 1 (unknown) to ~70 (an icon with
 * a full trophy cabinet). Recomputed per call, like the rest of the dataset
 * readers, so an OTA hydrate is respected.
 */
export function starPower(f: Footballer): number {
  const perType = new Map<HonourType, number>();
  for (const h of f.honours) {
    const times = Math.max(1, h.count ?? h.years?.length ?? 1);
    perType.set(h.type, (perType.get(h.type) ?? 0) + times);
  }
  let honours = 0;
  for (const [type, times] of perType) {
    const fame = HONOUR_FAME[type];
    if (fame) {
      honours += Math.min(fame[1], fame[0] * times);
    }
  }
  const tier = ICONS.has(f.id) ? ICON_POINTS : STARS.has(f.id) ? STAR_POINTS : 0;
  const current = f.tags?.includes('current-stars') ? 3 : 0;
  return 1 + tier + Math.min(HONOURS_CAP, honours) + current;
}
