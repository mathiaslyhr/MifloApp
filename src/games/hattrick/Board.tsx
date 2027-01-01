import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {getById, type Criterion} from '../../data/football';
import {getReduceMotion, PressableScale} from '../../core/ui';
import {curve, motion, radii, tones, useColors, usePlayerLook} from '../../theme';
import {AxisArt} from './AxisArt';
import {cellCriteria} from './engine';
import {criterionLabel} from './grid';
import {NameLines} from './NameLines';
import type {GridState} from './types';

/** An answer that just came in: a right one pops in, a wrong one shows in red and goes again. */
export type Verdict = {
  cell: number;
  right: boolean;
  footballerId: string;
  seq: string;
  /** Milliseconds to wait, for the one who answered and still has the search in front. */
  delay: number;
};

/** How long everyone gets to see how it went. */
export const HOLD = 1900;

type Props = {
  state: GridState;
  verdict: Verdict | null;
  /** Names to show in grey in the boxes nobody took. */
  examples: ReadonlyMap<number, {id: string; name: string}>;
  /** The box the player on turn has open on their own phone. */
  open?: {cell: number; color: string};
  /** What stands in the corner. */
  corner: React.ReactNode;
  /** Someone wants to read what a row or a column is. */
  onAsk: (label: string) => void;
  /** Left out when it is not your turn. */
  onPick?: (cell: number) => void;
};

/** One grid, four by four: what the rows and columns ask for, and the nine boxes. */
export function Board({state, verdict, examples, open, corner, onAsk, onPick}: Props) {
  const colors = useColors();
  const lookOf = usePlayerLook();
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
                <Box
                  state={state}
                  cell={cell}
                  pop={verdict?.right && verdict.cell === cell ? verdict.delay : undefined}
                  example={examples.get(cell)}
                  onPick={onPick}
                />
                {open?.cell === cell ? (
                  <View pointerEvents="none" style={[styles.open, {borderColor: lookOf(open.color).fill}]} />
                ) : null}
                {verdict?.cell === cell && !verdict.right ? <Flash key={verdict.seq} verdict={verdict} /> : null}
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
  pop,
  example,
  onPick,
}: {
  state: GridState;
  cell: number;
  /** Just taken: fill it while they watch, after this many milliseconds. */
  pop?: number;
  example?: {id: string; name: string};
  onPick?: (cell: number) => void;
}) {
  const {t} = useTranslation();
  const lookOf = usePlayerLook();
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
      {owner && player ? (
        <Taken key={pop === undefined ? 'still' : 'new'} color={lookOf(owner.color).fill} pop={pop}>
          <NameLines player={player} width={NAME_WIDTH} ink={lookOf(owner.color).ink} />
        </Taken>
      ) : player ? (
        <NameLines player={player} width={NAME_WIDTH} color="faint" />
      ) : null}
    </PressableScale>
  );
}

/** The whole box in the colour of whoever took it. */
function Taken({color, pop, children}: {color: string; pop?: number; children: React.ReactNode}) {
  const at = useRef(new Animated.Value(pop === undefined ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(at, {
      toValue: 1,
      delay: pop ?? 0,
      duration: getReduceMotion() ? 0 : motion.duration.slow,
      easing: motion.easing.spring,
      useNativeDriver: true,
    }).start();
  }, [at, pop]);
  return (
    <Animated.View
      style={[
        styles.flash,
        {
          backgroundColor: color,
          opacity: at,
          transform: [{scale: at.interpolate({inputRange: [0, 1], outputRange: [0.5, 1]})}],
        },
      ]}>
      {children}
    </Animated.View>
  );
}

function Flash({verdict}: {verdict: Verdict}) {
  const colors = useColors();
  const player = getById(verdict.footballerId);
  const shown = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const {delay} = verdict;
    const fade = (toValue: number, wait: number) =>
      Animated.timing(shown, {toValue, delay: wait, duration: motion.duration.fast, useNativeDriver: true});
    Animated.sequence([fade(1, delay), fade(0, HOLD - delay - 2 * motion.duration.fast)]).start();
    if (!getReduceMotion()) {
      Animated.timing(shake, {
        toValue: 1,
        delay,
        duration: motion.duration.slow,
        useNativeDriver: true,
      }).start();
    }
  }, [shown, shake, verdict]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.flash,
        {
          backgroundColor: colors.minus,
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
      {player ? <NameLines player={player} width={NAME_WIDTH} ink={tones.ink} /> : null}
    </Animated.View>
  );
}

/** Clear of the edge, and what a name has left of the narrowest box. */
const INSET = 9;
const NAME_WIDTH = 66;

const styles = StyleSheet.create({
  board: {borderWidth: 1, borderRadius: radii.tile, overflow: 'hidden', ...curve},
  row: {flexDirection: 'row'},
  under: {borderBottomWidth: 1},
  cell: {flex: 1, aspectRatio: 1},
  fill: {flex: 1},
  middle: {flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: INSET},
  open: {...StyleSheet.absoluteFill, borderWidth: 2},
  flash: {...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: INSET},
});
