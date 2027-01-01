/**
 * Type. Funnel Sans in three weights, the same face as mathiaslyhr.dk.
 * `fontFamily` is the PostScript name, which iOS and Android both resolve.
 * Numbers are always tabular (see `Text`), so nothing moves when a digit changes.
 */
export const fonts = {
  regular: 'FunnelSans-Regular',
  medium: 'FunnelSans-Medium',
  semibold: 'FunnelSans-SemiBold',
} as const;

type Variant = {
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  letterSpacing?: number;
};

export const type = {
  /** A score or a code: the one big thing on a screen. */
  display: {fontFamily: fonts.semibold, fontSize: 44, lineHeight: 48, letterSpacing: -1.6},
  /** Page titles. */
  title: {fontFamily: fonts.semibold, fontSize: 30, lineHeight: 34, letterSpacing: -0.9},
  /** Card titles. */
  heading: {fontFamily: fonts.medium, fontSize: 17, lineHeight: 22, letterSpacing: -0.1},
  body: {fontFamily: fonts.regular, fontSize: 15, lineHeight: 21},
  /** Values, buttons and anything that needs a little weight. */
  label: {fontFamily: fonts.medium, fontSize: 15, lineHeight: 20},
  small: {fontFamily: fonts.regular, fontSize: 13, lineHeight: 18},
} as const satisfies Record<string, Variant>;

export type TypeVariant = keyof typeof type;
