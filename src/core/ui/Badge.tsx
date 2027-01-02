import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet} from 'react-native';
import {motion, radii} from '../../theme';
import {Gradient} from './Gradient';
import {getReduceMotion} from './reduceMotion';
import {Text} from './Text';

/**
 * A purple number on the corner of a button. It jumps out of the icon, again for
 * every new one, and shrinks away when they are read. As on mathiaslyhr.dk.
 */
export function Badge({count}: {count: number}) {
  const out = useRef(new Animated.Value(0)).current;
  // Keeps the last number while it leaves.
  const [shown, setShown] = useState(count);

  useEffect(() => {
    if (count > 0) {
      setShown(count);
      if (getReduceMotion()) {
        out.setValue(1);
        return;
      }
      out.setValue(0);
      Animated.spring(out, {toValue: 1, ...motion.spring.pop, useNativeDriver: true}).start();
    } else {
      Animated.timing(out, {toValue: 0, duration: motion.duration.fast, useNativeDriver: true}).start(
        ({finished}) => finished && setShown(0),
      );
    }
  }, [count, out]);

  if (shown === 0) {
    return null;
  }
  const from = (start: number, end: number) =>
    out.interpolate({inputRange: [0, 1], outputRange: [start, end]});
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.badge,
        {
          opacity: out.interpolate({inputRange: [0, 0.3], outputRange: [0, 1], extrapolate: 'clamp'}),
          transform: [{translateX: from(-9, 0)}, {translateY: from(9, 0)}, {scale: from(0.2, 1)}],
        },
      ]}>
      <Gradient />
      <Text variant="label" color="onTone" maxFontSizeMultiplier={1} style={styles.number}>
        {shown > 99 ? '99+' : shown}
      </Text>
    </Animated.View>
  );
}

const SIZE = 20;

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: SIZE,
    height: SIZE,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  number: {fontSize: 12, lineHeight: 16},
});
