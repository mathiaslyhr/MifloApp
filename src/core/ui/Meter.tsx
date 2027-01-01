import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {fonts, motion, radii, tones, useColors} from '../../theme';
import {Gradient} from './Gradient';
import {getReduceMotion} from './reduceMotion';
import {Text} from './Text';

const PILL = 52;

/** How much of the whole, from 0 to 1. The number rides on the end of the bar. */
export function Meter({share}: {share: number}) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const at = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(at, {
      toValue: share,
      duration: getReduceMotion() ? 0 : motion.duration.count,
      easing: motion.easing.out,
      useNativeDriver: true,
    }).start();
  }, [at, share]);
  const label = `${Math.round(share * 100)}%`;
  // The pill stays inside the bar at both ends.
  const x = at.interpolate({inputRange: [0, 1], outputRange: [0, Math.max(0, width - PILL)]});
  return (
    <View
      accessible
      accessibilityLabel={label}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      style={styles.meter}>
      <View style={[styles.track, {backgroundColor: colors.off}]}>
        <Animated.View style={[styles.fill, {transform: [{translateX: Animated.add(x, PILL / 2 - width)}]}]}>
          <Gradient />
        </Animated.View>
      </View>
      <Animated.View style={[styles.pill, {transform: [{translateX: x}]}]}>
        <Text variant="small" color="onTone" maxFontSizeMultiplier={1} style={styles.number}>
          {label}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  meter: {height: 28, justifyContent: 'center'},
  track: {height: 5, borderRadius: radii.pill, overflow: 'hidden'},
  fill: {position: 'absolute', width: '100%', height: '100%', overflow: 'hidden'},
  pill: {
    position: 'absolute',
    width: PILL,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: tones.t6,
  },
  number: {fontFamily: fonts.semibold},
});
