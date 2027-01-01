import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {motion, radii, useColors} from '../../theme';
import {Gradient} from './Gradient';
import {getReduceMotion} from './reduceMotion';

/** Two sides of one whole. Yours is purple; the line between them glides into place. */
export function SplitBar({you, them}: {you: number; them: number}) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const total = you + them;
  const share = total ? you / total : 0.5;
  const at = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    Animated.timing(at, {
      toValue: share,
      duration: getReduceMotion() ? 0 : motion.duration.count,
      easing: motion.easing.out,
      useNativeDriver: true,
    }).start();
  }, [at, share]);
  // Both halves are full width and slide, so the round ends keep their shape.
  const gap = 2;
  const end = at.interpolate({inputRange: [0, 1], outputRange: [0, width]});
  return (
    <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={styles.bar}>
      <Animated.View
        style={[styles.half, {transform: [{translateX: Animated.subtract(end, width + gap)}]}]}>
        <Gradient />
      </Animated.View>
      <Animated.View
        style={[
          styles.half,
          {backgroundColor: colors.off, transform: [{translateX: Animated.add(end, gap)}]},
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {height: 10, borderRadius: radii.pill, overflow: 'hidden'},
  half: {position: 'absolute', width: '100%', height: '100%', borderRadius: radii.pill, overflow: 'hidden'},
});
