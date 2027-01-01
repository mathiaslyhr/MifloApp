import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {Check, X} from 'lucide-react-native';
import {motion, radii, useColors} from '../../theme';
import {getReduceMotion} from './reduceMotion';

type Props = {
  /** In the order they were taken: true went in, false did not. */
  shots: readonly boolean[];
  /** How many there are in all. The rest wait as dashed rings. */
  of?: number;
  size?: number;
  label: string;
};

/** A row of penalties: green in, red missed, dashed still to come. A new one pops into its ring. */
export function Shootout({shots, of = 5, size = 32, label}: Props) {
  return (
    <View accessible accessibilityLabel={label} style={[styles.row, {gap: size / 4}]}>
      {Array.from({length: Math.max(of, shots.length)}, (_, i) => (
        <Shot key={i} shot={shots[i]} size={size} />
      ))}
    </View>
  );
}

function Shot({shot, size}: {shot: boolean | undefined; size: number}) {
  const colors = useColors();
  const taken = shot !== undefined;
  const at = useRef(new Animated.Value(taken ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(at, {
      toValue: taken ? 1 : 0,
      duration: getReduceMotion() ? 0 : motion.duration.slow,
      easing: motion.easing.spring,
      useNativeDriver: true,
    }).start();
  }, [at, taken]);
  const Icon = shot ? Check : X;
  return (
    <View style={{width: size, height: size}}>
      <View style={[styles.ring, {borderColor: taken ? 'transparent' : colors.faint}]} />
      {taken ? (
        <Animated.View
          style={[
            styles.disc,
            {backgroundColor: shot ? colors.plus : colors.minus, opacity: at, transform: [{scale: at}]},
          ]}>
          <Icon size={size * 0.55} strokeWidth={2.8} color={colors.page} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row'},
  ring: {...StyleSheet.absoluteFill, borderRadius: radii.pill, borderWidth: 1.5, borderStyle: 'dashed'},
  disc: {...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill},
});
