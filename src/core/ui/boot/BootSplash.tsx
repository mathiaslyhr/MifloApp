import React, {useEffect, useRef} from 'react';
import {Animated, Easing, StyleSheet, useWindowDimensions} from 'react-native';
import {motion, useColors} from '../../../theme';
import {navigationRef} from '../../navigation/navigationRef';
import {Mark} from '../Mark';
import {getReduceMotion} from '../reduceMotion';
import {useBootStore} from './bootStore';

const BALL = 104;
/** Each bounce: how high, and how long up or down. Less and less, like a real ball. */
const BOUNCES = [
  {height: 120, ms: 230},
  {height: 42, ms: 140},
  {height: 12, ms: 80},
];

const fall = Easing.in(Easing.quad);
const rise = Easing.out(Easing.quad);

/**
 * The loading animation. The ball drops out of the island, bounces to a rest,
 * and then glides up to become the logo on the start screen. With Reduce Motion
 * it only fades.
 */
export function BootSplash() {
  const {width, height} = useWindowDimensions();
  const colors = useColors();
  const phase = useBootStore(s => s.phase);
  const ground = height / 2;
  const top = 30;

  const y = useRef(new Animated.Value(top - ground)).current;
  const squash = useRef(new Animated.Value(0)).current;
  const land = useRef(new Animated.Value(0)).current;
  const spot = useRef({x: width / 2, y: ground, size: BALL});

  useEffect(() => {
    const to = (value: Animated.Value, toValue: number, duration: number, easing: (n: number) => number) =>
      Animated.timing(value, {toValue, duration, easing, useNativeDriver: true});
    // The ball gives when it hits the ground, a little less every time.
    const hit = (force: number) =>
      Animated.sequence([to(squash, force, 50, rise), to(squash, 0, 110, rise)]);

    const calm = getReduceMotion();
    if (calm) {
      y.setValue(0);
    }
    const play = calm
      ? Animated.delay(500)
      : Animated.sequence([
          Animated.delay(120),
          to(y, 0, 430, fall),
          ...BOUNCES.map(({height: h, ms}, i) =>
            Animated.parallel([
              hit(1 / (i * 2 + 1)),
              Animated.sequence([to(y, -h, ms, rise), to(y, 0, ms, fall)]),
            ]),
          ),
        ]);

    play.start(({finished}) => {
      if (!finished) {
        return;
      }
      // Opened straight onto another page (an invite link)? Then just fade.
      const home = (navigationRef.getCurrentRoute()?.name ?? 'Tabs') === 'Tabs';
      const found = useBootStore.getState().spot;
      if (home && found && !calm) {
        spot.current = found;
      }
      useBootStore.setState({phase: 'land'});
      to(land, 1, motion.duration.open, motion.easing.open).start(() =>
        useBootStore.setState({phase: 'done'}),
      );
    });
    return () => play.stop();
  }, [land, squash, y]);

  if (phase === 'done') {
    return null;
  }

  const glides = spot.current.size !== BALL;
  const between = (from: number, to: number) =>
    land.interpolate({inputRange: [0, 1], outputRange: [from, to]});
  const clear = land.interpolate({inputRange: [0, 0.6], outputRange: [1, 0], extrapolate: 'clamp'});
  return (
    <Animated.View
      // Hidden from VoiceOver: the page underneath is what matters.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents={phase === 'play' ? 'auto' : 'none'}
      style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[StyleSheet.absoluteFill, {backgroundColor: colors.page, opacity: clear}]}
      />
      <Animated.View
        style={[
          styles.ball,
          {left: width / 2 - BALL / 2, top: ground - BALL / 2, opacity: glides ? 1 : clear},
          {
            transform: [
              {translateX: between(0, spot.current.x - width / 2)},
              {translateY: between(0, spot.current.y - ground)},
              {scale: between(1, spot.current.size / BALL)},
            ],
          },
        ]}>
        <Animated.View
          style={{
            transform: [
              {translateY: y},
              // Small while it is still inside the island.
              {
                scale: y.interpolate({
                  inputRange: [top - ground, -ground * 0.55, 0],
                  outputRange: [0.3, 1, 1],
                  extrapolate: 'clamp',
                }),
              },
              // Squashes against the ground, not around its middle.
              {translateY: squash.interpolate({inputRange: [0, 1], outputRange: [0, BALL * 0.07]})},
              {scaleX: squash.interpolate({inputRange: [0, 1], outputRange: [1, 1.1]})},
              {scaleY: squash.interpolate({inputRange: [0, 1], outputRange: [1, 0.86]})},
            ],
          }}>
          <Mark size={BALL} />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ball: {position: 'absolute', width: BALL, height: BALL}});
