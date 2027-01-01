/** What a Scout guess row shows in its text cells. */
import type {deriveAttributes} from './compare';
import type {ColumnKey} from './types';

/** Compact league labels for the tiny grid cell (colour carries the signal). */
const LEAGUE_SHORT: Record<string, string> = {
  'premier-league': 'PL',
  'la-liga': 'La Liga',
  'serie-a': 'Serie A',
  bundesliga: 'Bundes.',
  'ligue-1': 'Ligue 1',
  eredivisie: 'Ered.',
  'primeira-liga': 'Prim.',
  championship: 'EFL',
  mls: 'MLS',
  'saudi-pro-league': 'Saudi',
  'super-lig': 'Süper',
  'scottish-premiership': 'SPFL',
  brasileirao: 'Brasil',
  'liga-mx': 'Liga MX',
  'liga-argentina': 'Arg.',
};

export function leagueShort(league: string | undefined): string {
  if (!league) {
    return '—';
  }
  return LEAGUE_SHORT[league] ?? league.split('-')[0].slice(0, 5);
}

export function cellValue(key: ColumnKey, attrs: ReturnType<typeof deriveAttributes> | undefined): string {
  if (!attrs) {
    return '—';
  }
  switch (key) {
    case 'position':
      return attrs.position ?? '—';
    case 'league':
      return leagueShort(attrs.league);
    case 'age':
      return attrs.age !== undefined ? `${attrs.age}` : '—';
    default:
      return '—';
  }
}
