import React, {useEffect, useRef} from 'react';
import {Animated, type StyleProp, type ViewStyle} from 'react-native';
import {motion} from '../../theme';
import {getReduceMotion} from './reduceMotion';

type Props = {
  children: React.ReactNode;
  /** Hold back until this is true. */
  when?: boolean;
  /** Place in the line: each step waits a little longer. */
  order?: number;
  style?: StyleProp<ViewStyle>;
};

/** Something new on the screen: fades in and moves up a few points. */
export function Arrive({children, when = true, order = 0, style}: Props) {
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (when) {
      Animated.timing(shown, {
        toValue: 1,
        duration: motion.duration.slow,
        delay: order * motion.stagger.step,
        easing: motion.easing.out,
        useNativeDriver: true,
      }).start();
    }
  }, [order, shown, when]);
  const translateY = shown.interpolate({
    inputRange: [0, 1],
    outputRange: [getReduceMotion() ? 0 : 10, 0],
  });
  return (
    <Animated.View style={[style, {opacity: shown, transform: [{translateY}]}]}>{children}</Animated.View>
  );
}
