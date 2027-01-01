import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Check, X} from 'lucide-react-native';
import {Arrive, PitchIcon, Text} from '../../core/ui';
import {getById} from '../../data/football';
import {radii, spacing, useColors, usePlayerLook} from '../../theme';
import {statsOf} from './engine';
import type {GridState, Guess, Side} from './types';

type Props = {
  state: GridState;
  /** On turn, or the winner. Left out it is everybody. */
  turn?: string;
  /** They are about to guess. */
  guessing: boolean;
};

/** How many guesses you see. Older ones are in the match stats. */
const SEEN = 3;

/**
 * Under the score, like the top of a football match: the two against each other,
 * and where the goalscorers usually stand, the players they have guessed.
 */
export function MatchHeader({state, turn, guessing}: Props) {
  const colors = useColors();
  const two = state.sides.length === 2;
  return (
    <View style={styles.match}>
      {state.sides.map((side, i) => (
        <React.Fragment key={side.id}>
          {two && i === 1 ? (
            <View style={styles.middle}>
              <PitchIcon size={18} color={colors.faint} />
            </View>
          ) : null}
          <Player
            side={side}
            number={i + 1}
            mirrored={two && i === 1}
            guesses={statsOf(state, side.id).latest}
            next={guessing && side.id === turn}
            back={!!turn && side.id !== turn}
          />
        </React.Fragment>
      ))}
    </View>
  );
}

function Player({
  side,
  number,
  mirrored,
  guesses,
  next,
  back,
}: {
  side: Side;
  number: number;
  mirrored: boolean;
  guesses: readonly Guess[];
  next: boolean;
  back: boolean;
}) {
  const colors = useColors();
  const look = usePlayerLook()(side.color);
  const shown = guesses.slice(-(next ? SEEN - 1 : SEEN));
  const first = guesses.length - shown.length;
  const way = mirrored ? null : styles.reversed;
  return (
    <View style={[styles.player, mirrored ? null : styles.toTheMiddle, back ? styles.back : null]}>
      <View style={[styles.line, way, styles.who]}>
        <View style={[styles.badge, {backgroundColor: look.fill}]}>
          <Text variant="label" maxFontSizeMultiplier={1} style={{color: look.ink}}>
            {number}
          </Text>
        </View>
        <Text variant="heading" numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.name}>
          {side.name}
        </Text>
      </View>
      <View style={styles.guesses}>
        {shown.map((guess, i) => (
          <Arrive key={first + i} style={[styles.line, way]}>
            {guess.right ? (
              <Check size={13} strokeWidth={3} color={colors.plus} />
            ) : (
              <X size={13} strokeWidth={3} color={colors.minus} />
            )}
            <Text variant="small" color="soft" numberOfLines={1} maxFontSizeMultiplier={1.1} style={styles.name}>
              {surname(guess.id)}
            </Text>
          </Arrive>
        ))}
        {next ? (
          <View style={[styles.line, way, styles.next]}>
            <View style={[styles.ring, {borderColor: colors.faint}]} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const surname = (id: string) => (getById(id) ? id.split(',')[0] : '');

const LINE = 18;

const styles = StyleSheet.create({
  match: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm},
  player: {flex: 1, minWidth: 130, gap: spacing.sm},
  toTheMiddle: {alignItems: 'flex-end'},
  back: {opacity: 0.45},
  line: {flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%'},
  reversed: {flexDirection: 'row-reverse'},
  who: {gap: spacing.sm},
  badge: {width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill},
  name: {flexShrink: 1},
  middle: {width: 28, alignItems: 'center', paddingTop: 36},
  // Room for all of them from the start, so the board never moves.
  guesses: {height: LINE * SEEN, paddingHorizontal: 8},
  next: {height: LINE},
  ring: {width: 13, height: 13, borderWidth: 1.5, borderStyle: 'dashed', borderRadius: radii.pill},
});
