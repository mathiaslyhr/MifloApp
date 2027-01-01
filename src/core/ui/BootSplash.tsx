import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet, useWindowDimensions, View} from 'react-native';
import {motion, useColors} from '../../theme';
import {Mark} from './Mark';
import {getReduceMotion} from './reduceMotion';

/** Drawn large and shown small, so the ball stays sharp while it grows. */
const DRAWN = 480;
const START = 40;
const STEPS = 24;

/**
 * The loading animation. The ball starts in the middle and grows in one even
 * movement until you go through it, and the page is there on the other side.
 * With Reduce Motion the ball stands still and fades.
 */
export function BootSplash() {
  const {width, height} = useWindowDimensions();
  const colors = useColors();
  const at = useRef(new Animated.Value(0)).current;
  const [calm] = useState(getReduceMotion);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const run = Animated.timing(at, {
      toValue: 1,
      duration: motion.duration.boot,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    run.start(({finished}) => finished && setDone(true));
    return () => run.stop();
  }, [at]);

  if (done) {
    return null;
  }

  // The moment the ball covers every corner, inside its white rim.
  const covers = Math.hypot(width, height) / 0.86;
  const end = covers * 3;
  const full = Math.log(covers / START) / Math.log(end / START);
  // Growing by the same factor every moment is what looks even to the eye.
  const steps = Array.from({length: STEPS + 1}, (_, i) => i / STEPS);
  const scale = at.interpolate({
    inputRange: steps,
    outputRange: steps.map(t => (START * (end / START) ** t) / DRAWN),
  });
  const fade = at.interpolate({inputRange: [0, full, 1], outputRange: [1, 1, 0]});
  const page = at.interpolate({inputRange: [0, full, full + 0.001, 1], outputRange: [1, 1, 0, 0]});

  return (
    // Hidden from VoiceOver: the page underneath is what matters.
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.root]}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {backgroundColor: colors.page, opacity: calm ? fade : page},
        ]}
      />
      <Animated.View
        style={[
          styles.ball,
          {
            left: (width - DRAWN) / 2,
            top: (height - DRAWN) / 2,
            opacity: fade,
            transform: [{scale: calm ? 104 / DRAWN : scale}],
          },
        ]}>
        <Mark size={DRAWN} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {overflow: 'hidden'},
  ball: {position: 'absolute', width: DRAWN, height: DRAWN},
});
