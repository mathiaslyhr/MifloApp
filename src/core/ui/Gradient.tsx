import React, {useId} from 'react';
import {StyleSheet} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {gradients, type GradientStops} from '../../theme';

type Props = {stops?: GradientStops; /** From bottom left to top right. */ diagonal?: boolean};

/** Fills its parent with the purple ramp. The parent needs `overflow: 'hidden'`. */
export function Gradient({stops = gradients.button, diagonal = false}: Props) {
  const id = useId();
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
      <Defs>
        <LinearGradient id={id} x1="0" y1={diagonal ? '1' : '0'} x2="1" y2="0">
          {stops.map(([offset, color]) => (
            <Stop key={offset} offset={offset} stopColor={color} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
