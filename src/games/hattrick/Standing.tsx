import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from '../../core/ui';
import {radii, spacing, tones, useColors} from '../../theme';
import {matchScores} from './engine';
import type {GridState} from './types';

/** Everyone with their colour and their points. Filled with colour: it is their turn. */
export function Standing({state, turn}: {state: GridState; /** The side to fill. */ turn?: string}) {
  const colors = useColors();
  const scores = matchScores(state);
  const two = state.sides.length === 2;
  return (
    <View style={styles.row}>
      {state.sides.map((side, i) => {
        const on = side.id === turn;
        return (
          <View
            key={side.id}
            accessible
            accessibilityLabel={`${side.name}, ${scores[side.id]}`}
            style={[
              styles.side,
              // Two players meet in the middle, like on a scoreboard.
              two && i === 1 ? styles.mirrored : null,
              {backgroundColor: on ? side.color : colors.up, borderColor: side.color},
            ]}>
            <Text variant="label" numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.name, two && i === 1 ? styles.right : null, on ? styles.ink : null]}>
              {side.name}
            </Text>
            <Text variant="heading" maxFontSizeMultiplier={1.2} style={on ? styles.ink : null}>
              {scores[side.id]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm},
  side: {
    flexGrow: 1,
    flexBasis: '40%',
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 2,
    borderRadius: radii.pill,
  },
  mirrored: {flexDirection: 'row-reverse'},
  name: {flex: 1},
  right: {textAlign: 'right'},
  ink: {color: tones.ink},
});
