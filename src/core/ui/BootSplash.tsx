import React, {useEffect, useId, useRef, useState} from 'react';
import {Animated, Easing, StyleSheet} from 'react-native';
import Svg, {Circle, Path} from 'react-native-svg';
import {motion, useColors} from '../../theme';
import {BALL, BallFill, M} from './Mark';
import {getReduceMotion} from './reduceMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// One line without lifting the pen: it goes down the middle leg and up again.
const PEN =
  `M ${M.x1} ${M.bottom} L ${M.x1} ${M.top} ` +
  `A ${M.r} ${M.r} 0 0 1 ${M.x2} ${M.top} L ${M.x2} ${M.bottom} L ${M.x2} ${M.top} ` +
  `A ${M.r} ${M.r} 0 0 1 ${M.x3} ${M.top} L ${M.x3} ${M.short}`;

const LEG = M.bottom - M.top;
const HUMP = Math.PI * M.r;
const line = (x: number, from: number, to: number) => (t: number) => ({x, y: from + (to - from) * t});
const hump = (cx: number) => (t: number) => ({
  x: cx - M.r * Math.cos(Math.PI * t),
  y: M.top - M.r * Math.sin(Math.PI * t),
});
const PARTS = [
  {length: LEG, at: line(M.x1, M.bottom, M.top)},
  {length: HUMP, at: hump(M.x1 + M.r)},
  {length: LEG, at: line(M.x2, M.top, M.bottom)},
  {length: LEG, at: line(M.x2, M.bottom, M.top)},
  {length: HUMP, at: hump(M.x2 + M.r)},
  {length: M.short - M.top, at: line(M.x3, M.top, M.short)},
];
const TOTAL = PARTS.reduce((sum, part) => sum + part.length, 0);

/** Where the tip of the pen is after this much of the line. */
function tip(distance: number) {
  let left = distance;
  for (const part of PARTS) {
    if (left <= part.length) {
      return part.at(left / part.length);
    }
    left -= part.length;
  }
  return {x: M.x3, y: M.short};
}

const STEPS = 160;
const DISTANCE = Array.from({length: STEPS + 1}, (_, i) => (TOTAL * i) / STEPS);
const TIPS = DISTANCE.map(tip);

type Props = {
  /** The logo is drawn. The page can go in underneath while this fades. */
  onDrawn?: () => void;
};

/**
 * The loading animation. The purple ball draws the m in one line, drops off the
 * last leg and lands as its full stop. Then the page is there.
 * With Reduce Motion the finished logo just fades.
 */
export function BootSplash({onDrawn}: Props) {
  const colors = useColors();
  const id = useId();
  const [calm] = useState(getReduceMotion);
  const draw = useRef(new Animated.Value(calm ? TOTAL : 0)).current;
  const drop = useRef(new Animated.Value(calm ? 1 : 0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const [step, setStep] = useState<'draw' | 'drop' | 'done'>(calm ? 'drop' : 'draw');
  const drawn = useRef(onDrawn);

  useEffect(() => {
    // The first two move parts of a drawing, which only JavaScript can do.
    const drawing = Animated.timing(draw, {
      toValue: TOTAL,
      duration: motion.duration.boot,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    });
    const dropping = Animated.timing(drop, {
      toValue: 1,
      duration: motion.duration.drop,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    const leaving = Animated.timing(fade, {
      toValue: 0,
      delay: motion.duration.fast,
      duration: motion.duration.base,
      useNativeDriver: true,
    });
    const leave = () => {
      drawn.current?.();
      leaving.start(({finished}) => finished && setStep('done'));
    };
    if (calm) {
      leave();
    } else {
      drawing.start(({finished}) => {
        if (finished) {
          setStep('drop');
          dropping.start(end => end.finished && leave());
        }
      });
    }
    return () => [drawing, dropping, leaving].forEach(animation => animation.stop());
  }, [calm, draw, drop, fade]);

  if (step === 'done') {
    return null;
  }

  const drawing = step === 'draw';
  const cx = drawing
    ? draw.interpolate({inputRange: DISTANCE, outputRange: TIPS.map(point => point.x)})
    : BALL.cx;
  const cy = drawing
    ? draw.interpolate({inputRange: DISTANCE, outputRange: TIPS.map(point => point.y)})
    : drop.interpolate({
        inputRange: [0, 0.6, 0.8, 1],
        outputRange: [M.short, BALL.cy + 16, BALL.cy - 8, BALL.cy],
      });

  return (
    // Hidden from VoiceOver: the page underneath is what matters.
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.root, {backgroundColor: colors.page, opacity: fade}]}>
      <Svg width={190} height={190} viewBox="0 0 1024 1024">
        <BallFill id={id} />
        <AnimatedPath
          d={PEN}
          fill="none"
          stroke={colors.text}
          strokeWidth={M.stroke}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={`${TOTAL} ${TOTAL}`}
          strokeDashoffset={draw.interpolate({inputRange: [0, TOTAL], outputRange: [TOTAL, 0]})}
        />
        <AnimatedCircle cx={cx} cy={cy} r={BALL.r} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {alignItems: 'center', justifyContent: 'center'},
});
