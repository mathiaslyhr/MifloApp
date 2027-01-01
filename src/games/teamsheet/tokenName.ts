import type {FamousLineup, LineupPlayer} from '../../data/football';

/** Short name for a token: the surname, initialled when two players share it. */
export function tokenName(lineup: FamousLineup, player: LineupPlayer): string {
  const surnameOf = (name: string) => {
    const parts = name.trim().split(/\s+/);
    return parts[parts.length - 1];
  };
  const surname = surnameOf(player.name);
  const shared =
    lineup.players.filter(p => surnameOf(p.name) === surname).length > 1;
  return shared && player.name.includes(' ')
    ? `${player.name.trim()[0]}. ${surname}`
    : surname;
}
