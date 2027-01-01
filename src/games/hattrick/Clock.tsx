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

/** From one colour to another, `at` 0 to 1. */
export function blend(from: string, to: string, at: number): string {
  const part = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  const mixed = [1, 3, 5].map(i => Math.round(part(from, i) + (part(to, i) - part(from, i)) * at));
  return `#${mixed.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Plain for the first half, orange with half a minute left and red for the last ten seconds. */
const ORANGE = 30_000;
const RED = 10_000;

/** What is left of the turn. The ring empties and its colour glides from plain to orange to red. */
export function Clock({ms}: {ms: number}) {
  const colors = useColors();
  const half = (TURN_SECONDS * 1000) / 2;
  const color =
    ms > ORANGE
      ? blend(colors.text, colors.warn, Math.min(1, Math.max(0, (half - ms) / (half - ORANGE))))
      : blend(colors.warn, colors.minus, Math.min(1, (ORANGE - ms) / (ORANGE - RED)));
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
          stroke={color}
          strokeWidth={LINE}
          strokeLinecap="round"
          strokeDasharray={`${share * ROUND} ${ROUND}`}
        />
      </Svg>
      <Text variant="label" maxFontSizeMultiplier={1} style={{color}}>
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
