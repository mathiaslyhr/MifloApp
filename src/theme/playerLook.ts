import {playerColors, tones} from './colors';
import {useColors} from './useTheme';

/** How to paint a player: the first one is white on black and black on white, the others keep theirs. */
export function usePlayerLook(): (color: string) => {fill: string; ink: string} {
  const colors = useColors();
  return color =>
    color === playerColors[0] ? {fill: colors.text, ink: colors.page} : {fill: color, ink: tones.ink};
}
