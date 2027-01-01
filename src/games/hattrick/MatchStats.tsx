import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Card, Text} from '../../core/ui';
import {radii, spacing, usePlayerLook} from '../../theme';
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

/** Side by side, like after a football match. The best at something stands out, the rest is grey. */
export function MatchStats({state}: {state: GridState}) {
  const {t} = useTranslation();
  const lookOf = usePlayerLook();
  const all = state.sides.map(side => ({side, stats: statsOf(state, side.id)}));
  const time = shares(all.map(({stats}) => stats.ms));
  const played = time.some(Boolean);

  const row = (label: string, values: {text: string; best: boolean}[]) => {
    const cells = values.map(({text, best}, i) => (
      <Text
        key={i}
        variant="label"
        color={best ? 'text' : 'soft'}
        align={all.length > 2 ? 'center' : i === 0 ? 'left' : 'right'}
        maxFontSizeMultiplier={1.2}
        style={styles.value}>
        {text}
      </Text>
    ));
    const name = (
      <Text color="soft" align="center" numberOfLines={1} style={styles.label}>
        {t(`hattrick.${label}`)}
      </Text>
    );
    // More than two: the name above, and a number each in the order they have on top.
    return all.length === 2 ? (
      <View style={styles.line}>
        {cells[0]}
        {name}
        {cells[1]}
      </View>
    ) : (
      <View style={styles.group}>
        {name}
        <View style={styles.line}>{cells}</View>
      </View>
    );
  };

  return (
    <Card style={styles.card}>
      <Text variant="heading" align="center">
        {t('hattrick.stats')}
      </Text>
      <View style={styles.time}>
        {row('thinking', time.map(share => ({text: played ? `${share}%` : '–', best: played})))}
        <View style={styles.bar}>
          {all.map(({side}, i) => (
            <View
              key={side.id}
              // Before anyone has played, everyone has the same.
              style={[styles.part, {flexGrow: played ? time[i] : 1, backgroundColor: lookOf(side.color).fill}]}
            />
          ))}
        </View>
      </View>
      {LINES.map(line => {
        const values = all.map(({stats}) => line.value(stats));
        const known = values.filter((v): v is number => v !== null);
        const best = line.lowIsBest ? Math.min(...known) : Math.max(...known);
        return (
          <React.Fragment key={line.label}>
            {row(
              line.label,
              values.map(v => ({text: v === null ? '–' : line.show?.(v) ?? `${v}`, best: v !== null && v === best})),
            )}
          </React.Fragment>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {gap: spacing.lg, paddingHorizontal: spacing.xl},
  time: {gap: spacing.sm},
  bar: {height: 8, flexDirection: 'row', gap: 3, borderRadius: radii.pill, overflow: 'hidden'},
  part: {flexBasis: 0, minWidth: 8},
  line: {flexDirection: 'row', alignItems: 'center'},
  label: {flex: 2},
  value: {flex: 1},
  group: {gap: spacing.xs},
});
