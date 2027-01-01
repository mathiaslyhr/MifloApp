import React, {useEffect, useRef, useState} from 'react';
import {Animated} from 'react-native';
import {motion, type TypeVariant} from '../../theme';
import {getReduceMotion} from './reduceMotion';
import {Text} from './Text';

/** A number that counts from where it was to where it is going. */
export function Count({to, variant = 'display'}: {to: number; variant?: TypeVariant}) {
  const value = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = value.addListener(v => setShown(Math.round(v.value)));
    Animated.timing(value, {
      toValue: to,
      duration: getReduceMotion() ? 0 : motion.duration.count,
      easing: motion.easing.out,
      // Text cannot be driven natively.
      useNativeDriver: false,
    }).start();
    return () => value.removeListener(id);
  }, [to, value]);
  return (
    <Text variant={variant} accessibilityLabel={String(to)}>
      {shown}
    </Text>
  );
}
