import React, {useEffect, useRef, useState} from 'react';
import {Animated, ScrollView, StyleSheet, View} from 'react-native';
import {Check, X} from 'lucide-react-native';
import Svg, {Defs, LinearGradient, Rect, Stop} from 'react-native-svg';
import {motion, radii, tones, useColors} from '../../theme';
import {getReduceMotion} from './reduceMotion';

type Props = {
  /** In the order they were taken: true went in, false did not. */
  shots: readonly boolean[];
  /** One more is about to be taken, and waits as a dashed ring. */
  next?: boolean;
  /** Milliseconds before a new one fills its ring. */
  delay?: number;
  size?: number;
  label: string;
};

/** How many you see at once. The half one says there is more to the side. */
const SEEN = 5;

/**
 * A row of guesses: green right, red wrong, dashed the one you are on. The newest
 * are to the right; with more than five you scroll sideways to the old ones.
 */
export function Shootout({shots, next, delay = 0, size = 32, label}: Props) {
  const colors = useColors();
  const scroll = useRef<ScrollView>(null);
  const gap = size / 3;
  const count = shots.length + (next ? 1 : 0);
  const more = count > SEEN;
  const width = SEEN * (size + gap) + size / 2;
  const [edge, setEdge] = useState({left: true, right: false});
  return (
    <View accessible accessibilityLabel={label} style={more ? {width} : null}>
      <ScrollView
        ref={scroll}
        horizontal
        scrollEnabled={more}
        showsHorizontalScrollIndicator={false}
        onContentSizeChange={() => scroll.current?.scrollToEnd({animated: false})}
        onScroll={({nativeEvent: {contentOffset, contentSize, layoutMeasurement}}) => {
          const left = contentOffset.x > 2;
          const right = contentOffset.x < contentSize.width - layoutMeasurement.width - 2;
          if (left !== edge.left || right !== edge.right) {
            setEdge({left, right});
          }
        }}
        scrollEventThrottle={32}
        contentContainerStyle={{gap}}>
        {shots.map((shot, i) => (
          <Shot key={i} shot={shot} size={size} delay={delay} />
        ))}
        {next ? <Shot key={shots.length} size={size} /> : null}
      </ScrollView>
      {more && edge.left ? <Fade width={size * 1.4} color={colors.page} /> : null}
      {more && edge.right ? <Fade width={size * 1.4} color={colors.page} right /> : null}
    </View>
  );
}

/** Lets the row run out into the page instead of being cut. */
function Fade({width, color, right}: {width: number; color: string; right?: boolean}) {
  const id = right ? 'fade-right' : 'fade-left';
  return (
    <View pointerEvents="none" style={[styles.fade, {width}, right ? {right: 0} : {left: 0}]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1={right ? '1' : '0'} y1="0" x2={right ? '0' : '1'} y2="0">
            <Stop offset={0} stopColor={color} />
            <Stop offset={1} stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function Shot({shot, size, delay = 0}: {shot?: boolean; size: number; delay?: number}) {
  const colors = useColors();
  const taken = shot !== undefined;
  // One you watched being taken keeps its ring until it is filled.
  const waited = useRef(!taken).current;
  const at = useRef(new Animated.Value(taken ? 1 : 0)).current;
  useEffect(() => {
    if (taken) {
      Animated.timing(at, {
        toValue: 1,
        delay,
        duration: getReduceMotion() ? 0 : motion.duration.slow,
        easing: motion.easing.spring,
        useNativeDriver: true,
      }).start();
    }
  }, [at, taken, delay]);
  const Icon = shot ? Check : X;
  return (
    <View style={{width: size, height: size}}>
      {waited ? <View style={[styles.ring, {borderColor: colors.faint}]} /> : null}
      {taken ? (
        <Animated.View
          style={[
            styles.disc,
            {backgroundColor: shot ? colors.plus : colors.minus, opacity: at, transform: [{scale: at}]},
          ]}>
          <Icon size={size * 0.6} strokeWidth={3} color={tones.ink} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {...StyleSheet.absoluteFill, borderRadius: radii.pill, borderWidth: 1.5, borderStyle: 'dashed'},
  disc: {...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill},
  fade: {position: 'absolute', top: 0, bottom: 0},
});
