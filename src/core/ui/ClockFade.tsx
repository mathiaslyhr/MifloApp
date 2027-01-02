import React, {useId} from 'react';
import {Animated, StyleSheet} from 'react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {useColors} from '../../theme';
import {useScrollY} from './scroll';

/** What scrolls up fades out softly behind the clock, so you can still read the time. */
export function ClockFade({height}: {height: number}) {
  const id = useId();
  const colors = useColors();
  const y = useScrollY();
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.fade,
        {
          height: height + 12,
          opacity: y.interpolate({inputRange: [0, 24], outputRange: [0, 1], extrapolate: 'clamp'}),
        },
      ]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset={0} stopColor={colors.page} stopOpacity={0.95} />
            <Stop offset={0.45} stopColor={colors.page} stopOpacity={0.7} />
            <Stop offset={1} stopColor={colors.page} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fade: {position: 'absolute', left: 0, right: 0, top: 0},
});
