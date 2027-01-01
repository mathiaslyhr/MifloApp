import React from 'react';
import {StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import {curve, radii, spacing, useColors} from '../../theme';

/** The box things sit in: one pixel line, smooth corners, no shadow. */
export function Card({children, style}: {children: React.ReactNode; style?: StyleProp<ViewStyle>}) {
  const colors = useColors();
  return (
    <View style={[styles.card, {backgroundColor: colors.up, borderColor: colors.frame}, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {borderRadius: radii.tile, borderWidth: 1, padding: spacing.xl, ...curve},
});
