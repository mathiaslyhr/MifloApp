import React from 'react';
import {StyleSheet, View} from 'react-native';
import type {LucideIcon} from 'lucide-react-native';
import {motion, radii, useColors} from '../../theme';
import {Badge} from './Badge';
import {PressableScale} from './PressableScale';

export const DISC = 40;

type Props = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  /** How many new things there are behind it. */
  badge?: number;
};

/** A round button with only an icon. The whole disc gets smaller when you press it. */
export function IconButton({icon: Icon, label, onPress, badge = 0}: Props) {
  const colors = useColors();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      to={motion.press.small}
      // A thumb still gets 44 points.
      hitSlop={2}>
      <View style={[styles.disc, {backgroundColor: colors.up, borderColor: colors.edge}]}>
        <Icon size={18} strokeWidth={2} color={colors.text} />
      </View>
      <Badge count={badge} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  disc: {
    width: DISC,
    height: DISC,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
  },
});
