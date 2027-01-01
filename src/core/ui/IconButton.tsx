import React from 'react';
import {Pressable, StyleSheet} from 'react-native';
import type {LucideIcon} from 'lucide-react-native';
import {minTapTarget, radii, useColors} from '../../theme';

type Props = {icon: LucideIcon; label: string; onPress: () => void};

/** A round button with only an icon. The icon never moves: a press just darkens the disc. */
export function IconButton({icon: Icon, label, onPress}: Props) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({pressed}) => [
        styles.disc,
        {backgroundColor: pressed ? colors.upPress : colors.up, borderColor: colors.edge},
      ]}>
      <Icon size={22} strokeWidth={2.2} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  disc: {
    width: minTapTarget,
    height: minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
  },
});
