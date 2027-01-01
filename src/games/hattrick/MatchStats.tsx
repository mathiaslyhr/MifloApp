import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Card, Text} from '../../core/ui';
import {radii, spacing, tones, useColors} from '../../theme';
import {clockLabel} from '../shared/format';
import {statsOf} from './engine';
import type {GridState, SideStats} from './types';

/** One line: how to write it, and who does best. Nothing to compare yet gives null. */
type Line = {
  label: 'right' | 'wrong' | 'accuracy' | 'perTurn';
  value: (s: SideStats) => number | null;
  show?: (value: number) => string;
  lowIsBest?: boolean;
};

const LINES: readonly Line[] = [
  {label: 'right', value: s => s.right},
  {label: 'wrong', value: s => s.wrong, lowIsBest: true},
  {
    label: 'accuracy',
    value: s => (s.right + s.wrong > 0 ? Math.round((100 * s.right) / (s.right + s.wrong)) : null),
    show: v => `${v}%`,
  },
  {label: 'perTurn', value: s => (s.turns > 0 ? s.ms / s.turns : null), show: clockLabel, lowIsBest: true},
];

/** Whole percents that always add up to 100. */
export function shares(values: readonly number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (total === 0) {
    return values.map(() => 0);
  }
  let sum = 0;
  let given = 0;
  return values.map(v => {
    sum += v;
    const upTo = Math.round((100 * sum) / total);
    const share = upTo - given;
    given = upTo;
    return share;
  });
}

/** Side by side, like after a football match. The best at something has it in their colour. */
export function MatchStats({state}: {state: GridState}) {
  const {t} = useTranslation();
  const colors = useColors();
  const all = state.sides.map(side => ({side, stats: statsOf(state, side.id)}));
  const time = shares(all.map(({stats}) => stats.ms));
  const two = all.length === 2;

  const cells = (line: Line) => {
    const values = all.map(({stats}) => line.value(stats));
    const known = values.filter((v): v is number => v !== null);
    const best = line.lowIsBest ? Math.min(...known) : Math.max(...known);
    // Level, or only one of them has anything to show: nobody is best.
    const decided = known.length > 1 && known.some(v => v !== best);
    return all.map(({side}, i) => {
      const value = values[i];
      const wins = decided && value === best;
      return (
        <View
          key={side.id}
          style={[styles.value, two ? null : styles.narrow, wins ? {backgroundColor: side.color} : null]}>
          <Text variant="label" maxFontSizeMultiplier={1.2} style={wins ? styles.ink : null}>
            {value === null ? '–' : line.show?.(value) ?? value}
          </Text>
        </View>
      );
    });
  };

  return (
    <Card style={styles.card}>
      <Text variant="heading" align="center">
        {t('hattrick.stats')}
      </Text>
      <View style={styles.time}>
        <Text align="center">{t('hattrick.thinking')}</Text>
        <View style={styles.bar}>
          {all.map(({side}, i) => (
            <View
              key={side.id}
              accessible
              accessibilityLabel={`${side.name}, ${time[i]}%`}
              style={[
                styles.part,
                i === 0 ? styles.first : null,
                i === all.length - 1 ? styles.last : null,
                two && i === 1 ? styles.toTheRight : null,
                // Before anyone has played, everyone has the same.
                {flexGrow: time.some(Boolean) ? time[i] : 1, backgroundColor: side.color},
              ]}>
              {time[i] >= 12 ? (
                <Text variant="label" maxFontSizeMultiplier={1} style={styles.ink}>
                  {time[i]}%
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      </View>
      {two ? (
        LINES.map(line => {
          const [left, right] = cells(line);
          return (
            <View key={line.label} style={styles.line}>
              {left}
              <Text align="center" numberOfLines={1} style={styles.label}>
                {t(`hattrick.${line.label}`)}
              </Text>
              {right}
            </View>
          );
        })
      ) : (
        // More than two: a column for each, in the order and colour they have on top.
        <View style={styles.many}>
          {LINES.map(line => (
            <View key={line.label} style={styles.group}>
              <Text align="center" style={{color: colors.soft}}>
                {t(`hattrick.${line.label}`)}
              </Text>
              <View style={styles.spread}>{cells(line)}</View>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {gap: spacing.md, paddingHorizontal: spacing.lg},
  time: {gap: spacing.sm, paddingBottom: spacing.xs},
  bar: {height: 32, flexDirection: 'row', gap: 3},
  part: {flexBasis: 0, minWidth: 16, justifyContent: 'center', paddingHorizontal: spacing.md, overflow: 'hidden'},
  first: {borderTopLeftRadius: radii.pill, borderBottomLeftRadius: radii.pill},
  last: {borderTopRightRadius: radii.pill, borderBottomRightRadius: radii.pill},
  toTheRight: {alignItems: 'flex-end'},
  ink: {color: tones.ink},
  line: {flexDirection: 'row', alignItems: 'center'},
  label: {flex: 1},
  value: {minWidth: 56, height: 32, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: radii.pill},
  narrow: {minWidth: 48, paddingHorizontal: spacing.sm},
  many: {gap: spacing.md},
  group: {gap: spacing.xs},
  spread: {flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.xs},
});
