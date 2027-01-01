import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Shootout, Text} from '../../core/ui';
import {LATEST, statsOf} from './engine';
import type {GridState} from './types';

export type Tone = 'text' | 'plus' | 'minus' | 'warn' | 'info';

type Props = {
  state: GridState;
  /** Whose turn it is, or was a moment ago. */
  sideId: string;
  /** They have just answered, so the last ring has been filled. */
  answered: boolean;
  text: string;
  tone: Tone;
};

/**
 * The top of the page while you play: one line with what is going on, and how the
 * player on turn has done lately. Everything the game has to say is said here.
 */
export function TurnInfo({state, sideId, answered, text, tone}: Props) {
  const {t} = useTranslation();
  const {right, wrong, latest} = statsOf(state, sideId);
  // One ring is always free for the guess they are about to make.
  const shots = answered ? latest : latest.slice(-(LATEST - 1));
  return (
    <View style={styles.info}>
      <Text variant="heading" color={tone} align="center" numberOfLines={1} accessibilityLiveRegion="polite">
        {text}
      </Text>
      <Shootout
        key={sideId}
        shots={shots}
        of={LATEST}
        size={18}
        label={t('hattrick.ofRight', {right, all: right + wrong})}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  info: {alignItems: 'center', gap: 6, maxWidth: '100%'},
});
