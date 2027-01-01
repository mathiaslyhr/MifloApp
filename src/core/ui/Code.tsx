import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {curve, radii, spacing, tones, useColors} from '../../theme';
import {Text} from './Text';

type Props = {
  value: string;
  length?: number;
  /** The box that takes the next letter. */
  at?: number;
  wrong?: boolean;
  onPress: (box: number) => void;
};

/** The code you type, one letter per box. Tap a box to change what is in it. */
export function Code({value, length = 4, at, wrong, onPress}: Props) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      {Array.from({length}, (_, i) => (
        <Pressable
          key={i}
          // VoiceOver reads the field behind the boxes instead.
          accessible={false}
          onPress={() => onPress(i)}
          style={[
            styles.box,
            {
              backgroundColor: colors.well,
              borderColor: wrong ? colors.minus : i === at ? tones.t5 : colors.edge,
              // All four are red, so the one you picked stands out by its line.
              borderWidth: wrong && i === at ? 2 : 1,
            },
          ]}>
          <Text variant="display" maxFontSizeMultiplier={1}>
            {value[i] ?? ''}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: spacing.sm},
  box: {
    flex: 1,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
    ...curve,
  },
});
