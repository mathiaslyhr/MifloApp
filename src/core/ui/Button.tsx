import React from 'react';
import {StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';
import type {LucideIcon} from 'lucide-react-native';
import {curve, radii, spacing, tones, useColors} from '../../theme';
import {Gradient} from './Gradient';
import {PressableScale} from './PressableScale';
import {Text} from './Text';

type Props = {
  label: string;
  onPress: () => void;
  /** `main` is purple: one per screen, for the thing you most likely want. */
  look?: 'main' | 'quiet';
  icon?: LucideIcon;
  disabled?: boolean;
  /** For a button on a line with other things. */
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({label, onPress, look = 'quiet', icon: Icon, disabled, small, style}: Props) {
  const colors = useColors();
  const main = look === 'main';
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{disabled: !!disabled}}
      disabled={disabled}
      onPress={onPress}
      // Out here, since the press effect sets the opacity of what is inside.
      containerStyle={[style, disabled ? styles.disabled : null]}
      style={[
        styles.button,
        small ? styles.small : null,
        main ? null : {backgroundColor: colors.up, borderWidth: 1, borderColor: colors.edge},
      ]}>
      {main ? <Gradient /> : null}
      {Icon ? (
        <View>
          <Icon size={18} strokeWidth={2} color={main ? tones.ink : colors.text} />
        </View>
      ) : null}
      <Text variant="label" color={main ? 'onTone' : 'text'} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.pill,
    overflow: 'hidden',
    ...curve,
  },
  small: {height: 36, paddingHorizontal: spacing.lg},
  disabled: {opacity: 0.4},
});
