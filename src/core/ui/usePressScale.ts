import {useEffect, useRef} from 'react';
import {Animated} from 'react-native';
import {motion} from '../../theme';
import {getReduceMotion} from './reduceMotion';

/**
 * How everything you press feels, as on Apple's own buttons: it gets smaller and
 * a little darker under the finger, and springs back when you let go. A quick tap
 * still goes all the way down first, or you would not see it.
 *
 * With Reduce Motion it only gets darker.
 */
export function usePressScale(to: number = motion.press.scale) {
  const down = useRef(new Animated.Value(0)).current;
  const since = useRef(0);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);

  const onPressIn = () => {
    clearTimeout(wait.current);
    since.current = Date.now();
    Animated.timing(down, {
      toValue: 1,
      duration: motion.duration.press,
      easing: motion.easing.out,
      useNativeDriver: true,
    }).start();
  };
  const onPressOut = () => {
    const left = motion.duration.press - (Date.now() - since.current);
    const up = () =>
      Animated.spring(down, {toValue: 0, ...motion.spring.press, useNativeDriver: true}).start();
    clearTimeout(wait.current);
    if (left > 0) {
      wait.current = setTimeout(up, left);
    } else {
      up();
    }
  };

  return {
    /** Spread onto an `Animated.View`'s `style`. */
    animatedStyle: {
      transform: [
        {scale: down.interpolate({inputRange: [0, 1], outputRange: [1, getReduceMotion() ? 1 : to]})},
      ],
      opacity: down.interpolate({
        inputRange: [0, 1],
        outputRange: [1, motion.press.opacity],
        extrapolate: 'clamp',
      }),
    },
    onPressIn,
    onPressOut,
  };
}
