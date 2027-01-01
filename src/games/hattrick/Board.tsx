import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {getById, type Criterion} from '../../data/football';
import {PressableScale, Seat, Text, toast} from '../../core/ui';
import {curve, radii, spacing, tones, useColors} from '../../theme';
import {ArtIcon} from './assets/ArtIcon';
import {criterionIcon, criterionImage} from './criterionIcon';
import {cellCriteria} from './engine';
import {criterionLabel, criterionShortLabel} from './grid';
import type {GridState} from './types';

type Props = {
  state: GridState;
  mySide?: string;
  /** Names to show in grey in the boxes nobody took. */
  examples: ReadonlyMap<number, {name: string}>;
  /** Left out when it is not your turn. */
  onPick?: (cell: number) => void;
};

/** Three rows, three columns and the nine boxes between them. */
export function Board({state, mySide, examples, onPick}: Props) {
  return (
    <View style={styles.board}>
      <View style={styles.row}>
        <View style={styles.side} />
        {state.cols.map((c, i) => (
          <Axis key={i} criterion={c} />
        ))}
      </View>
      {state.rows.map((r, row) => (
        <View key={row} style={styles.row}>
          <Axis criterion={r} side />
          {state.cols.map((_, col) => (
            <Box
              key={col}
              state={state}
              cell={row * 3 + col}
              mySide={mySide}
              example={examples.get(row * 3 + col)?.name}
              onPick={onPick}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

/** What a row or a column asks for. Tap it to read it in full. */
function Axis({criterion, side}: {criterion: Criterion; side?: boolean}) {
  const label = criterionLabel(criterion);
  const number = criterion.kind === 'shirtNumber';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => toast.neutral(label)}
      containerStyle={side ? styles.side : styles.cell}
      style={[styles.axis, side ? styles.axisSide : null]}>
      {number ? (
        <Text variant="heading" maxFontSizeMultiplier={1}>
          {criterion.number}
        </Text>
      ) : (
        <ArtIcon image={criterionImage(criterion)} emoji={criterionIcon(criterion)} imageStyle={styles.art} />
      )}
      <Text variant="small" color="soft" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>
        {number ? 'No.' : criterionShortLabel(criterion)}
      </Text>
    </PressableScale>
  );
}

function Box({
  state,
  cell,
  mySide,
  example,
  onPick,
}: {
  state: GridState;
  cell: number;
  mySide?: string;
  example?: string;
  onPick?: (cell: number) => void;
}) {
  const {t} = useTranslation();
  const colors = useColors();
  const taken = state.board[cell];
  const owner = taken ? state.sides.findIndex(s => s.id === taken.sideId) : -1;
  const mine = owner >= 0 && state.sides[owner].id === mySide;
  const name = taken ? getById(taken.footballerId)?.name ?? '' : example;
  const {row, col} = cellCriteria(state, cell);
  const asks = `${criterionLabel(row)}, ${criterionLabel(col)}`;
  const open = !taken && !!onPick;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={taken ? `${asks}: ${name}, ${state.sides[owner]?.name}` : `${t('hattrick.pick')} ${asks}`}
      disabled={!open}
      onPress={() => onPick?.(cell)}
      containerStyle={styles.cell}
      style={[
        styles.box,
        {backgroundColor: colors.up, borderColor: mine ? tones.t5 : open ? colors.edge : colors.frame},
      ]}>
      {owner >= 0 ? <Seat size={32} name={state.sides[owner].name} number={owner + 1} mine={mine} /> : null}
      {name ? (
        <Text
          variant="small"
          color={taken ? 'text' : 'faint'}
          align="center"
          numberOfLines={2}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1}>
          {name}
        </Text>
      ) : null}
    </PressableScale>
  );
}

const HEIGHT = 92;

const styles = StyleSheet.create({
  board: {gap: spacing.sm},
  row: {flexDirection: 'row', gap: spacing.sm},
  side: {width: 64},
  cell: {flex: 1},
  axis: {height: 64, alignItems: 'center', justifyContent: 'center', gap: spacing.xs},
  axisSide: {height: HEIGHT},
  art: {width: 32, height: 32},
  box: {
    height: HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    padding: spacing.xs,
    borderWidth: 1,
    borderRadius: radii.card,
    ...curve,
  },
});
