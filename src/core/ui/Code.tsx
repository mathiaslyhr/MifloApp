import React from 'react';
import {StyleSheet, View} from 'react-native';
import {curve, radii, spacing, tones, useColors} from '../../theme';
import {Text} from './Text';

type Props = {
  value: string;
  length?: number;
  /** `typing` lights up the next box. */
  typing?: boolean;
  height?: number;
};

/** A match code, one letter per box, as wide as the page. The same boxes show it and take it. */
export function Code({value, length = 4, typing, height = 96}: Props) {
  const colors = useColors();
  return (
    <View accessible accessibilityLabel={value.split('').join(' ')} style={styles.row}>
      {Array.from({length}, (_, i) => (
        <View
          key={i}
          style={[
            styles.box,
            {
              height,
              backgroundColor: colors.well,
              borderColor: typing && i === Math.min(value.length, length - 1) ? tones.t5 : colors.edge,
            },
          ]}>
          <Text
            variant="display"
            maxFontSizeMultiplier={1}
            style={height < 80 ? styles.small : undefined}>
            {value[i] ?? ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: spacing.sm},
  box: {flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radii.card, borderWidth: 1, ...curve},
  small: {fontSize: 32, lineHeight: 38, letterSpacing: -0.8},
});
