/**
 * Corner radii. Pair them with `borderCurve: 'continuous'` (see `curve`), which
 * is iOS's own superellipse. Anything you can press is fully round.
 */
export const radii = {card: 20, tile: 28, pill: 999} as const;

export const curve = {borderCurve: 'continuous'} as const;
