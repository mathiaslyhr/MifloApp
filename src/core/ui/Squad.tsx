import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {motion, radii, spacing, useColors} from '../../theme';
import {Arrive} from './Arrive';
import {Face} from './Face';
import {useReduceMotion} from './reduceMotion';
import {Text} from './Text';

const SIZE = 64;

type Player = {id: string; name: string; photo?: string | null; note?: string};
type Props = {players: readonly Player[]; /** A free spot at the end, with this under it. */ free?: string};

/** Everyone in a match, side by side. Whoever joins arrives at the end of the line. */
export function Squad({players, free}: Props) {
  return (
    <View style={styles.squad}>
      {players.map(p => (
        <Arrive key={p.id} style={styles.player}>
          <Face name={p.name} photo={p.photo} size={SIZE} />
          <Text variant="label" align="center" numberOfLines={1} style={styles.name}>
            {p.name}
          </Text>
          <Text variant="small" color="soft" align="center" numberOfLines={1}>
            {p.note ?? ' '}
          </Text>
        </Arrive>
      ))}
      {free ? <FreeSpot label={free} /> : null}
    </View>
  );
}

function FreeSpot({label}: {label: string}) {
  const colors = useColors();
  const calm = useReduceMotion();
  const breath = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (calm) {
      breath.setValue(1);
      return;
    }
    const to = (toValue: number) =>
      Animated.timing(breath, {
        toValue,
        duration: motion.duration.pulse,
        easing: motion.easing.inOut,
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([to(0.45), to(1)]));
    loop.start();
    return () => loop.stop();
  }, [breath, calm]);
  return (
    <View style={styles.player}>
      <Animated.View style={[styles.spot, {borderColor: colors.faint, opacity: breath}]} />
      <Text variant="label" color="soft" align="center" numberOfLines={1} style={styles.name}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  squad: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: spacing.lg},
  player: {width: 88, alignItems: 'center'},
  name: {marginTop: spacing.sm, width: '100%', paddingHorizontal: spacing.xs},
  spot: {width: SIZE, height: SIZE, borderRadius: radii.pill, borderWidth: 1.5, borderStyle: 'dashed'},
});
