import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Check, X} from 'lucide-react-native';
import {radii, spacing, useColors} from '../../theme';

type Props = {
  /** In the order they were taken: true went in, false did not. */
  shots: readonly boolean[];
  /** How many there are in all. The rest wait as empty rings. */
  of?: number;
  size?: number;
  label: string;
};

/** A row of penalties: green in, red missed, empty still to come. */
export function Shootout({shots, of = 5, size = 32, label}: Props) {
  const colors = useColors();
  return (
    <View accessible accessibilityLabel={label} style={styles.row}>
      {Array.from({length: Math.max(of, shots.length)}, (_, i) => {
        const shot = shots[i];
        const Icon = shot ? Check : X;
        const taken = shot !== undefined;
        return (
          <View
            key={i}
            style={[
              styles.spot,
              {width: size, height: size, borderColor: colors.off},
              taken && {backgroundColor: shot ? colors.plus : colors.minus, borderWidth: 0},
            ]}>
            {taken ? <Icon size={size / 2} strokeWidth={2.6} color={colors.page} /> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: spacing.sm},
  spot: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 2,
  },
});
