import React, {useId} from 'react';
import Svg, {Circle, Defs, LinearGradient, Path, Stop} from 'react-native-svg';
import {gradients, useColors} from '../../theme';

/**
 * The m and its ball, in the app icon's 1024 space. Keep in step with
 * scripts/generate-app-icon.mjs.
 */
export const M = {
  stroke: 92,
  /** Radius of the humps. */
  r: 100,
  x1: 302,
  x2: 502,
  x3: 702,
  /** Where the humps spring from. */
  top: 430,
  bottom: 660,
  /** The right leg is short, to make room for the ball. */
  short: 510,
} as const;
export const BALL = {cx: M.x3, cy: 650, r: 54} as const;

const PATH =
  `M ${M.x1} ${M.bottom} L ${M.x1} ${M.top} A ${M.r} ${M.r} 0 0 1 ${M.x2} ${M.top} L ${M.x2} ${M.bottom} ` +
  `M ${M.x2} ${M.top} A ${M.r} ${M.r} 0 0 1 ${M.x3} ${M.top} L ${M.x3} ${M.short}`;

// Cut close, so `size` is the height you see.
const BOX = {
  x: M.x1 - M.stroke / 2,
  y: M.top - M.r - M.stroke / 2,
  right: BALL.cx + BALL.r,
  bottom: M.bottom + M.stroke / 2,
};
const WIDTH = BOX.right - BOX.x;
const HEIGHT = BOX.bottom - BOX.y;

/** The light on the ball, from bottom left to top right. */
export function BallFill({id}: {id: string}) {
  return (
    <Defs>
      <LinearGradient id={id} x1="0" y1="1" x2="1" y2="0">
        {gradients.mark.map(([offset, color]) => (
          <Stop key={offset} offset={offset} stopColor={color} />
        ))}
      </LinearGradient>
    </Defs>
  );
}

/** The logo: a round m in the text colour, with the purple ball as its full stop. */
export function Mark({size = 28}: {size?: number}) {
  const id = useId();
  const colors = useColors();
  return (
    <Svg
      width={(size * WIDTH) / HEIGHT}
      height={size}
      viewBox={`${BOX.x} ${BOX.y} ${WIDTH} ${HEIGHT}`}
      accessibilityRole="image"
      accessibilityLabel="Miflo">
      <BallFill id={id} />
      <Path
        d={PATH}
        fill="none"
        stroke={colors.text}
        strokeWidth={M.stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle {...BALL} fill={`url(#${id})`} />
    </Svg>
  );
}
