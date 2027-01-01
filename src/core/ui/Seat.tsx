import React from 'react';
import {StyleSheet, View} from 'react-native';
import {onRim, radii, tones, useColors} from '../../theme';
import {Face} from './Face';
import {Text} from './Text';

const BADGE = 20;

type Props = {
  size: number;
  name: string;
  number: number;
  /** A purple ring: this one is you. */
  mine?: boolean;
  captain?: boolean;
};

/** Someone's place in a game: a circle with the number they joined as. */
export function Seat({size, name, number, mine, captain}: Props) {
  const colors = useColors();
  return (
    <View>
      <Face name={name} number={number} size={size} />
      {mine ? <View style={styles.ring} /> : null}
      {captain ? (
        <View
          style={[
            styles.captain,
            {
              top: onRim(size, BADGE),
              right: onRim(size, BADGE),
              backgroundColor: colors.text,
              borderColor: colors.up,
            },
          ]}>
          <Text variant="label" maxFontSizeMultiplier={1} style={[styles.c, {color: colors.page}]}>
            C
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** A place nobody has taken: dashed. */
export function FreeSeat({size, label, pressed}: {size: number; label: string; pressed?: boolean}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.free,
        {
          width: size,
          height: size,
          borderColor: pressed ? tones.t5 : colors.faint,
          backgroundColor: colors.up,
        },
      ]}>
      <Text variant="small" color="soft" maxFontSizeMultiplier={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {...StyleSheet.absoluteFill, borderRadius: radii.pill, borderWidth: 2.5, borderColor: tones.t5},
  captain: {
    position: 'absolute',
    width: BADGE,
    height: BADGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  c: {fontSize: 11, lineHeight: 14},
  free: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
});
