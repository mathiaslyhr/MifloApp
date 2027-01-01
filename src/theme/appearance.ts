/**
 * Dark or light. The app starts dark, like mathiaslyhr.dk, and remembers what
 * you pick in Settings. `system` follows the phone.
 */
import {Appearance} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {create} from 'zustand';

export const APPEARANCES = ['dark', 'light', 'system'] as const;
export type AppearanceMode = (typeof APPEARANCES)[number];

const KEY = 'app.appearance';
const DEFAULT: AppearanceMode = 'dark';

type State = {mode: AppearanceMode};

export const useAppearanceStore = create<State>(() => ({mode: DEFAULT}));

/** Native chrome (keyboard, action sheets, alerts) follows the same choice. */
function apply(mode: AppearanceMode) {
  Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
  useAppearanceStore.setState({mode});
}

/** Read the saved choice. Called once at launch; falls back to dark. */
export async function loadAppearance(): Promise<void> {
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  apply(APPEARANCES.find(a => a === saved) ?? DEFAULT);
}

/**
 * Change it now and remember it. Rejects if the write fails, so the caller can
 * say that the choice will not survive a relaunch.
 */
export async function setAppearance(mode: AppearanceMode): Promise<void> {
  apply(mode);
  await AsyncStorage.setItem(KEY, mode);
}
