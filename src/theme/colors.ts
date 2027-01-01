/**
 * Colour roles, dark and light. Copied role by role from mathiaslyhr.dk, where
 * the only difference is the brand ramp: orange there, purple here.
 *
 * Dark: the closer a surface is, the lighter it gets.
 * Light: grey page, near-white tiles and white things lifted by a soft shadow.
 *
 * The rule that matters most: purple means "press me", "on or working" or
 * "data". Everything else is grey. Pictures and crests keep their own colours.
 */

/** The brand ramp, from deep to pale. */
export const tones = {
  t0: '#3A1FB0',
  t1: '#5A35E8',
  t2: '#6844EE',
  t3: '#7A58F4',
  t4: '#8B6DF8',
  t5: '#9C82FB',
  t6: '#AD97FD',
  t7: '#BFADFF',
  t8: '#CFC2FF',
  t9: '#DFD6FF',
  t10: '#F0EBFF',
  /** Text and icons on top of the ramp. */
  ink: '#140A33',
} as const;

/**
 * One colour per player in a game, in the order they joined. They stay clear of
 * the four that mean something (`plus`, `minus`, `warn`, `info`), and carry the
 * ink of the ramp on top, dark and light.
 */
export const playerColors = [
  '#9C82FB', '#F06AD8', '#3CCFC4', '#C9CBD3', '#C69A6D', '#D9B8FF',
  '#8E9BB8', '#C2D45A', '#B46BE0', '#A7E3DD', '#E8C9B5',
] as const;

/** Gradient stops as [offset, colour]. */
export type GradientStops = readonly (readonly [number, string])[];

export const gradients = {
  /** Primary buttons and progress, left to right. */
  button: [[0, tones.t3], [0.48, tones.t5], [1, tones.t7]],
  /** The logo, from bottom left to top right. */
  mark: [
    [0, tones.t1],
    [0.32, tones.t3],
    [0.47, tones.t5],
    [0.6, tones.t7],
    [0.72, tones.t9],
    [0.85, tones.t10],
    [1, '#FDFCFF'],
  ],
} as const satisfies Record<string, GradientStops>;

export type Palette = {
  page: string;
  tile: string;
  /** Cards, buttons and fields. */
  up: string;
  upPress: string;
  /** Things that float: toasts, sheets, the nav bar. */
  float: string;
  /** Inset fills, such as the grey icon disc. */
  well: string;
  /** Segmented control: the track and the thumb on it. */
  track: string;
  thumb: string;
  /** The pill behind the page you are on, in the nav bar. */
  tab: string;
  /** The unfilled part of a bar. */
  off: string;
  /** Hairline inside a card. */
  line: string;
  /** Hairline around a card. */
  frame: string;
  /** Hairline around anything you can press or type in. */
  edge: string;
  text: string;
  text2: string;
  soft: string;
  faint: string;
  /** Right. */
  plus: string;
  /** Wrong, or nearly out of time. */
  minus: string;
  /** Look here: someone asks something, or time is running. */
  warn: string;
  /** Just so you know. */
  info: string;
  scrim: string;
  shadow: string;
};

export const dark: Palette = {
  page: '#0B0B0C',
  tile: '#161617',
  up: '#1F1F21',
  upPress: '#19191B',
  float: '#262628',
  well: '#2A2A2D',
  track: '#1F1F21',
  thumb: '#3A3A3D',
  tab: '#3A3A3D',
  off: '#3A3A3D',
  line: '#FFFFFF14',
  frame: '#2A2A2D',
  edge: '#FFFFFF1A',
  text: '#F2F2F3',
  text2: '#CDCDCD',
  soft: '#A0A0A5',
  faint: '#8F8F94',
  plus: '#4ADE80',
  minus: '#F87171',
  warn: '#FFB23E',
  info: '#5AB4FF',
  scrim: '#00000099',
  shadow: '#000000',
};

export const light: Palette = {
  page: '#F0F0F2',
  tile: '#F9F9FA',
  up: '#FFFFFF',
  upPress: '#EBEBEE',
  float: '#FFFFFF',
  well: '#ECECEF',
  track: '#EBEBEE',
  thumb: '#FFFFFF',
  tab: '#ECECEF',
  off: '#D3D3D8',
  line: '#0000000F',
  frame: '#E4E4E8',
  edge: '#00000017',
  text: '#18181A',
  text2: '#3E3E43',
  soft: '#62626A',
  faint: '#6E6E76',
  plus: '#15803D',
  minus: '#C8241F',
  warn: '#A85A00',
  info: '#0B6BCB',
  scrim: '#00000059',
  shadow: '#000000',
};

export const palettes = {dark, light} as const;
export type Scheme = keyof typeof palettes;
