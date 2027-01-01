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
  /** As high as the arrow back, for the top of a page. */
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
      containerStyle={style}
      style={[
        styles.button,
        small ? styles.small : null,
        main ? null : {backgroundColor: colors.up, borderWidth: 1, borderColor: colors.edge},
        disabled ? styles.disabled : null,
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
  small: {height: 40, paddingHorizontal: spacing.lg},
  disabled: {opacity: 0.4},
});
