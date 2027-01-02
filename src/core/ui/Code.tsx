import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {curve, motion, tones, useColors} from '../../theme';
import {PressableScale} from './PressableScale';
import {getReduceMotion} from './reduceMotion';
import {Text} from './Text';

type Props = {
  value: string;
  length?: number;
  /** The box that takes the next letter. */
  at?: number;
  wrong?: boolean;
  /** Being checked: a wave goes through the boxes. */
  busy?: boolean;
  onPress: (box: number) => void;
};

const WIDTH = 52;
const HEIGHT = 56;
const GAP = 8;

/**
 * The code you type, one letter per box. Letters rise into their box, and the
 * line around the next one glides along. Tap a box to change what is in it.
 * The same movements as the code field on mathiaslyhr.dk.
 */
export function Code({value, length = 4, at, wrong, busy, onPress}: Props) {
  const colors = useColors();
  const on = at !== undefined && at < length;
  const [box, setBox] = useState(at ?? 0);
  if (on && at !== box) {
    setBox(at);
  }
  const x = useRef(new Animated.Value(box * (WIDTH + GAP))).current;
  const seen = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => {
    const to = box * (WIDTH + GAP);
    if (getReduceMotion()) {
      x.setValue(to);
    } else {
      Animated.spring(x, {toValue: to, ...motion.spring.glide, useNativeDriver: true}).start();
    }
  }, [box, x]);
  useEffect(() => {
    Animated.timing(seen, {toValue: on ? 1 : 0, duration: motion.duration.fast, useNativeDriver: true}).start();
  }, [on, seen]);

  return (
    <View style={styles.row}>
      {Array.from({length}, (_, i) => (
        <Box key={i} order={i} letter={value[i]} wrong={wrong} busy={busy} onPress={() => onPress(i)} />
      ))}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.box,
          styles.ring,
          {borderColor: wrong ? colors.minus : tones.t5, opacity: seen, transform: [{translateX: x}]},
        ]}>
        {value[box] ? null : <Caret />}
      </Animated.View>
    </View>
  );
}

type BoxProps = {order: number; letter?: string; wrong?: boolean; busy?: boolean; onPress: () => void};

function Box({order, letter, wrong, busy, onPress}: BoxProps) {
  const colors = useColors();
  const swell = useRef(new Animated.Value(1)).current;

  // It swells a touch when it gets a letter.
  useEffect(() => {
    if (letter && !getReduceMotion()) {
      const to = (toValue: number) =>
        Animated.timing(swell, {toValue, duration: 130, easing: motion.easing.inOut, useNativeDriver: true});
      Animated.sequence([to(1.07), to(1)]).start();
    }
  }, [letter, swell]);

  useEffect(() => {
    if (!busy || getReduceMotion()) {
      return;
    }
    const to = (toValue: number) =>
      Animated.timing(swell, {toValue, duration: 200, easing: motion.easing.inOut, useNativeDriver: true});
    const wave = Animated.loop(
      Animated.sequence([Animated.delay(order * 90), to(0.92), to(1), Animated.delay((3 - order) * 90 + 150)]),
    );
    wave.start();
    return () => {
      wave.stop();
      swell.setValue(1);
    };
  }, [busy, order, swell]);

  return (
    <PressableScale
      // VoiceOver reads the field behind the boxes instead.
      accessible={false}
      onPress={onPress}>
      <Animated.View
        style={[
          styles.box,
          {
            backgroundColor: colors.well,
            borderColor: wrong ? colors.minus : colors.edge,
            transform: [{scale: swell}],
          },
        ]}>
        {letter ? <Letter key={letter}>{letter}</Letter> : null}
      </Animated.View>
    </PressableScale>
  );
}

/** Rises into the box. */
function Letter({children}: {children: string}) {
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(shown, {
      toValue: 1,
      duration: motion.duration.slow,
      easing: motion.easing.out,
      useNativeDriver: true,
    }).start();
  }, [shown]);
  const still = getReduceMotion();
  const from = (start: number, end: number) =>
    shown.interpolate({inputRange: [0, 1], outputRange: [still ? end : start, end]});
  return (
    <Animated.View style={{opacity: shown, transform: [{translateY: from(16, 0)}, {scale: from(0.7, 1)}]}}>
      <Text variant="heading" maxFontSizeMultiplier={1} style={styles.letter}>
        {children}
      </Text>
    </Animated.View>
  );
}

/** Where the next letter goes. It breathes. */
function Caret() {
  const colors = useColors();
  const breath = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (getReduceMotion()) {
      return;
    }
    const to = (toValue: number) =>
      Animated.timing(breath, {toValue, duration: 600, easing: motion.easing.inOut, useNativeDriver: true});
    const loop = Animated.loop(Animated.sequence([to(0.15), to(1)]));
    loop.start();
    return () => loop.stop();
  }, [breath]);
  return <Animated.View style={[styles.caret, {backgroundColor: colors.text, opacity: breath}]} />;
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: GAP, alignSelf: 'center'},
  box: {
    width: WIDTH,
    height: HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 1,
    ...curve,
  },
  ring: {position: 'absolute', left: 0, top: 0, borderWidth: 2},
  letter: {fontSize: 20, lineHeight: 26},
  caret: {width: 2, height: 20, borderRadius: 1},
});
