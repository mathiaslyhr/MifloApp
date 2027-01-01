import {useMemo} from 'react';
import {useColorScheme} from 'react-native';
import {useAppearanceStore} from './appearance';
import {palettes, type Palette, type Scheme} from './colors';

/** The scheme on screen right now, with `system` resolved. */
export function useScheme(): Scheme {
  const mode = useAppearanceStore(s => s.mode);
  const phone = useColorScheme();
  if (mode !== 'system') {
    return mode;
  }
  return phone === 'light' ? 'light' : 'dark';
}

export function useColors(): Palette {
  return palettes[useScheme()];
}

/** Styles that depend on the palette. Pass a module-level factory. */
export function useThemedStyles<T>(factory: (c: Palette) => T): T {
  const colors = useColors();
  return useMemo(() => factory(colors), [factory, colors]);
}
