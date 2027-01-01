import React from 'react';
import {StyleSheet, View} from 'react-native';
import Svg, {Circle} from 'react-native-svg';
import {Text} from '../../core/ui';
import {useColors} from '../../theme';
import {clockLabel} from '../shared/format';
import {TURN_SECONDS} from './engine';

const SIZE = 64;
const LINE = 4;
const R = (SIZE - LINE) / 2;
const ROUND = 2 * Math.PI * R;

/** What is left of the turn. The ring empties, and turns orange and then red. */
export function Clock({ms}: {ms: number}) {
  const colors = useColors();
  const tone = ms <= 10_000 ? 'minus' : ms <= 30_000 ? 'warn' : 'text';
  const share = Math.min(1, Math.max(0, ms / (TURN_SECONDS * 1000)));
  return (
    <View style={styles.clock}>
      <Svg width={SIZE} height={SIZE} style={styles.ring}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={colors.off} strokeWidth={LINE} />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          fill="none"
          stroke={colors[tone]}
          strokeWidth={LINE}
          strokeLinecap="round"
          strokeDasharray={`${share * ROUND} ${ROUND}`}
        />
      </Svg>
      <Text variant="label" color={tone} maxFontSizeMultiplier={1}>
        {clockLabel(ms)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  clock: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  // Starts at twelve o'clock.
  ring: {position: 'absolute', transform: [{rotate: '-90deg'}]},
});
