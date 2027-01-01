import React, {useId} from 'react';
import Svg, {Circle, Defs, LinearGradient, RadialGradient, Stop} from 'react-native-svg';
import {gradients, tones} from '../../theme';

/** The logo: a purple ball lit from the top right. The app icon is the same light in a square. */
export function Mark({size = 96}: {size?: number}) {
  const id = useId();
  const ball = {cx: 50, cy: 50, r: 48};
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden>
      <Defs>
        <LinearGradient id={`${id}fill`} x1="0" y1="1" x2="1" y2="0">
          {gradients.mark.map(([offset, color]) => (
            <Stop key={offset} offset={offset} stopColor={color} />
          ))}
        </LinearGradient>
        <RadialGradient id={`${id}shade`}>
          <Stop offset={0.55} stopColor={tones.t0} stopOpacity={0} />
          <Stop offset={1} stopColor={tones.t0} stopOpacity={0.44} />
        </RadialGradient>
        <RadialGradient id={`${id}rim`}>
          <Stop offset={0.86} stopColor="white" stopOpacity={0} />
          <Stop offset={0.95} stopColor="white" stopOpacity={0.95} />
          <Stop offset={1} stopColor="white" stopOpacity={0.85} />
        </RadialGradient>
      </Defs>
      <Circle {...ball} fill={`url(#${id}fill)`} />
      <Circle {...ball} fill={`url(#${id}shade)`} />
      <Circle {...ball} fill={`url(#${id}rim)`} />
    </Svg>
  );
}
