import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {getById, type Criterion} from '../../data/football';
import {getReduceMotion, PressableScale} from '../../core/ui';
import {curve, motion, radii, useColors} from '../../theme';
import {AxisArt} from './AxisArt';
import {cellCriteria} from './engine';
import {criterionLabel} from './grid';
import {NameLines} from './NameLines';
import type {GridState} from './types';

/** An answer that just came in, shown in green or red for a moment. */
export type Verdict = {cell: number; right: boolean; footballerId: string; seq: string};

/** How long the green or the red stays, before it fades to how the board is now. */
export const HOLD = 1300;

type Props = {
  state: GridState;
  verdict: Verdict | null;
  /** Names to show in grey in the boxes nobody took. */
  examples: ReadonlyMap<number, {id: string; name: string}>;
  /** What stands in the corner. */
  corner: React.ReactNode;
  /** Someone wants to read what a row or a column is. */
  onAsk: (label: string) => void;
  /** Left out when it is not your turn. */
  onPick?: (cell: number) => void;
};

/** One grid, four by four: what the rows and columns ask for, and the nine boxes. */
export function Board({state, verdict, examples, corner, onAsk, onPick}: Props) {
  const colors = useColors();
  const right = {borderRightWidth: 1, borderColor: colors.frame};
  return (
    <View style={[styles.board, {borderColor: colors.frame, backgroundColor: colors.up}]}>
      <View style={[styles.row, styles.under, {borderColor: colors.frame, backgroundColor: colors.page}]}>
        <View style={[styles.cell, right]}>{corner}</View>
        {state.cols.map((c, i) => (
          <View key={i} style={[styles.cell, i < 2 ? right : null]}>
            <Axis criterion={c} onAsk={onAsk} />
          </View>
        ))}
      </View>
      {state.rows.map((r, row) => (
        <View key={row} style={[styles.row, row < 2 ? styles.under : null, {borderColor: colors.frame}]}>
          <View style={[styles.cell, right, {backgroundColor: colors.page}]}>
            <Axis criterion={r} onAsk={onAsk} />
          </View>
          {state.cols.map((_, col) => {
            const cell = row * 3 + col;
            return (
              <View key={col} style={[styles.cell, col < 2 ? right : null]}>
                <Box state={state} cell={cell} example={examples.get(cell)} onPick={onPick} />
                {verdict?.cell === cell ? <Flash key={verdict.seq} verdict={verdict} /> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Tap it to read it in full. */
function Axis({criterion, onAsk}: {criterion: Criterion; onAsk: (label: string) => void}) {
  const label = criterionLabel(criterion);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => onAsk(label)}
      containerStyle={styles.fill}
      style={styles.middle}>
      <AxisArt criterion={criterion} size={36} />
    </PressableScale>
  );
}

function Box({
  state,
  cell,
  example,
  onPick,
}: {
  state: GridState;
  cell: number;
  example?: {id: string; name: string};
  onPick?: (cell: number) => void;
}) {
  const {t} = useTranslation();
  const taken = state.board[cell];
  const owner = taken ? state.sides.find(s => s.id === taken.sideId) : undefined;
  const player = taken ? getById(taken.footballerId) : example;
  const {row, col} = cellCriteria(state, cell);
  const asks = `${criterionLabel(row)}, ${criterionLabel(col)}`;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={taken ? `${asks}: ${player?.name ?? ''}, ${owner?.name}` : `${t('hattrick.pick')} ${asks}`}
      disabled={!!taken || !onPick}
      onPress={() => onPick?.(cell)}
      containerStyle={styles.fill}
      style={styles.middle}>
      {/* The ring has the colour of whoever took the box. */}
      {owner ? <View style={[styles.ring, {borderColor: owner.color}]} /> : null}
      {player ? <NameLines player={player} width={NAME_WIDTH} color={taken ? 'text' : 'faint'} /> : null}
    </PressableScale>
  );
}

function Flash({verdict}: {verdict: Verdict}) {
  const colors = useColors();
  const player = getById(verdict.footballerId);
  const shown = useRef(new Animated.Value(1)).current;
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(shown, {
      toValue: 0,
      delay: HOLD,
      duration: motion.duration.slow,
      useNativeDriver: true,
    }).start();
    if (!verdict.right && !getReduceMotion()) {
      Animated.timing(shake, {toValue: 1, duration: motion.duration.slow, useNativeDriver: true}).start();
    }
  }, [shown, shake, verdict]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.flash,
        {
          backgroundColor: verdict.right ? colors.plus : colors.minus,
          opacity: shown,
          transform: [
            {
              translateX: shake.interpolate({
                inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
                outputRange: [0, -6, 6, -5, 3, 0],
              }),
            },
          ],
        },
      ]}>
      {player ? <NameLines player={player} width={NAME_WIDTH} ink={colors.page} /> : null}
    </Animated.View>
  );
}

/** Clear of the ring, and what a name has left of the narrowest box. */
const INSET = 9;
const NAME_WIDTH = 66;

const styles = StyleSheet.create({
  board: {borderWidth: 1, borderRadius: radii.tile, overflow: 'hidden', ...curve},
  row: {flexDirection: 'row'},
  under: {borderBottomWidth: 1},
  cell: {flex: 1, aspectRatio: 1},
  fill: {flex: 1},
  middle: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: INSET},
  ring: {position: 'absolute', top: 5, left: 5, right: 5, bottom: 5, borderWidth: 2.5, borderRadius: radii.card, ...curve},
  flash: {...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: INSET},
});
