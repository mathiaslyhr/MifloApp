import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Shootout, Text} from '../../core/ui';
import {radii, spacing, usePlayerLook} from '../../theme';
import {matchScores, statsOf} from './engine';
import type {GridState, Side} from './types';

type Props = {
  state: GridState;
  /** Who it is about right now: on turn, or the winner. Left out it is everybody. */
  turn?: string;
  /** They are about to guess, so a dashed ring waits for it. */
  guessing: boolean;
  /** The side on this phone. Their own guess is shown when the search has slid away. */
  mySide?: string;
  slide: number;
};

/**
 * The scoreboard: each player has one place with their name, their guesses and
 * their points. Whoever is on turn stands out, the rest step back.
 */
export function Standing({state, turn, guessing, mySide, slide}: Props) {
  const {t} = useTranslation();
  const lookOf = usePlayerLook();
  const scores = matchScores(state);
  const two = state.sides.length === 2;

  const player = (side: Side, mirrored: boolean) => {
    const {right, wrong, latest} = statsOf(state, side.id);
    return (
      <View style={[styles.player, mirrored ? styles.mirrored : null]}>
        <View style={[styles.who, mirrored ? styles.reversed : null]}>
          <View style={[styles.dot, {backgroundColor: lookOf(side.color).fill}]} />
          <Text variant="label" numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.name}>
            {side.name}
          </Text>
        </View>
        <View style={styles.guesses}>
          <Shootout
            shots={latest.map(guess => guess.right)}
            next={guessing && side.id === turn}
            delay={side.id === mySide ? slide : 0}
            size={DOT}
            label={t('hattrick.ofRight', {right, all: right + wrong})}
          />
        </View>
      </View>
    );
  };
  const step = (side: Side) => (turn && side.id !== turn ? styles.back : null);

  if (two) {
    const [left, right] = state.sides;
    return (
      <View style={styles.row}>
        <View style={[styles.half, step(left)]}>{player(left, false)}</View>
        <View
          accessible
          accessibilityLabel={`${left.name} ${scores[left.id]}, ${right.name} ${scores[right.id]}`}
          style={styles.score}>
          <Text variant="title" maxFontSizeMultiplier={1} style={step(left)}>
            {scores[left.id]}
          </Text>
          <Text variant="heading" color="faint" maxFontSizeMultiplier={1}>
            –
          </Text>
          <Text variant="title" maxFontSizeMultiplier={1} style={step(right)}>
            {scores[right.id]}
          </Text>
        </View>
        <View style={[styles.half, step(right)]}>{player(right, true)}</View>
      </View>
    );
  }
  return (
    <View style={styles.many}>
      {state.sides.map(side => (
        <View key={side.id} style={[styles.one, step(side)]}>
          <View style={styles.half}>{player(side, false)}</View>
          <Text variant="heading" maxFontSizeMultiplier={1.2}>
            {scores[side.id]}
          </Text>
        </View>
      ))}
    </View>
  );
}

const DOT = 16;

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  half: {flex: 1},
  score: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  player: {gap: 6, alignItems: 'flex-start'},
  mirrored: {alignItems: 'flex-end'},
  who: {flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%'},
  reversed: {flexDirection: 'row-reverse'},
  dot: {width: 8, height: 8, borderRadius: radii.pill},
  name: {flexShrink: 1},
  // Always there, so nothing moves when the first guess comes.
  guesses: {height: DOT},
  back: {opacity: 0.4},
  many: {flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.xl, rowGap: spacing.md},
  one: {flexGrow: 1, flexBasis: '40%', flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
});
