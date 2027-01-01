import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {radii, spacing, useColors} from '../../theme';
import type {Outcome} from '../stats/duelRecord';
import {Gradient} from './Gradient';
import {Text} from './Text';

/** The last games as letters, newest to the right. A win is purple. */
export function Form({outcomes}: {outcomes: readonly Outcome[]}) {
  const {t} = useTranslation();
  const colors = useColors();
  return (
    <View
      accessible
      accessibilityLabel={outcomes.map(o => t(`form.${o}`)).join(', ')}
      style={styles.row}>
      {outcomes.map((o, i) => (
        <View key={i} style={[styles.spot, {backgroundColor: colors.well}]}>
          {o === 'win' ? <Gradient diagonal /> : null}
          <Text
            variant="label"
            color={o === 'win' ? 'onTone' : 'soft'}
            maxFontSizeMultiplier={1}
            style={styles.letter}>
            {t(`form.${o}Short`)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: 6},
  spot: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  letter: {fontSize: 13, lineHeight: 18, marginHorizontal: -spacing.xs},
});
