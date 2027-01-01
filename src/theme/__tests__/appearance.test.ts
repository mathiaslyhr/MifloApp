import {Appearance} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {loadAppearance, setAppearance, useAppearanceStore} from '../appearance';
import {dark, light, tones} from '../colors';

/** WCAG contrast between two opaque hex colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map(i => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
});

test('starts dark when nothing is saved', async () => {
  await loadAppearance();
  expect(useAppearanceStore.getState().mode).toBe('dark');
});

test('remembers the choice and hands it to native chrome', async () => {
  await setAppearance('light');
  useAppearanceStore.setState({mode: 'dark'});
  await loadAppearance();
  expect(useAppearanceStore.getState().mode).toBe('light');
  expect(Appearance.setColorScheme).toHaveBeenLastCalledWith('light');
});

test('ignores a saved value it does not know', async () => {
  await AsyncStorage.setItem('app.appearance', 'sepia');
  await loadAppearance();
  expect(useAppearanceStore.getState().mode).toBe('dark');
});

test('text is readable on every surface, in both schemes', () => {
  for (const c of [dark, light]) {
    for (const bg of [c.page, c.tile, c.up, c.float]) {
      expect(contrast(c.text, bg)).toBeGreaterThan(7);
      expect(contrast(c.soft, bg)).toBeGreaterThan(4.5);
    }
  }
  for (const t of [tones.t3, tones.t5, tones.t7]) {
    expect(contrast(tones.ink, t)).toBeGreaterThan(4);
  }
});
