import React from 'react';
import {StyleSheet, View} from 'react-native';
import {curve, radii, spacing, tones, useColors} from '../../theme';
import {Text} from './Text';

type Props = {value: string; length?: number; /** Being typed: the next cell lights up. */ typing?: boolean};

/** A match code, one letter per cell. The same cells show it and take it. */
export function Code({value, length = 4, typing}: Props) {
  const colors = useColors();
  return (
    <View accessible accessibilityLabel={value.split('').join(' ')} style={styles.row}>
      {Array.from({length}, (_, i) => (
        <View
          key={i}
          style={[
            styles.cell,
            {
              backgroundColor: colors.well,
              borderColor: typing && i === Math.min(value.length, length - 1) ? tones.t5 : colors.edge,
            },
          ]}>
          <Text variant="display" maxFontSizeMultiplier={1}>
            {value[i] ?? ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', justifyContent: 'center', gap: spacing.sm},
  cell: {
    width: 68,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
    borderWidth: 1,
    ...curve,
  },
});
