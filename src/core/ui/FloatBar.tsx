import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import type {LucideIcon} from 'lucide-react-native';
import {motion, radii, spacing, tones, useColors} from '../../theme';
import {Gradient} from './Gradient';
import {PressableScale} from './PressableScale';
import {getReduceMotion} from './reduceMotion';
import {Text} from './Text';

export type FloatAction = {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  /** Purple: the thing you most likely want. */
  main?: boolean;
  disabled?: boolean;
};

type Props = {actions?: readonly FloatAction[]; /** Instead of buttons, when there is only to wait. */ text?: string};

/**
 * What you can do on a page, in a pill that floats and looks like the nav bar. Goes in the
 * `foot` of a `Screen`. Give it a new `key` when it asks something new, and it
 * comes up from below again.
 */
export function FloatBar({actions = [], text}: Props) {
  const colors = useColors();
  const up = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(up, {
      toValue: 1,
      duration: getReduceMotion() ? 0 : motion.duration.slow,
      easing: motion.easing.out,
      useNativeDriver: true,
    }).start();
  }, [up]);
  return (
    <Animated.View
      style={[
        styles.bar,
        {
          backgroundColor: colors.float,
          borderColor: colors.edge,
          opacity: up,
          transform: [{translateY: up.interpolate({inputRange: [0, 1], outputRange: [40, 0]})}],
        },
      ]}>
      {actions.map(({label, icon: Icon, onPress, main, disabled}) => (
        <PressableScale
          key={label}
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{disabled: !!disabled}}
          disabled={disabled}
          onPress={onPress}
          containerStyle={disabled ? styles.disabled : null}
          style={styles.action}>
          {main ? <Gradient /> : null}
          {/* In a View, or the gradient covers it. */}
          <View>
            <Icon size={20} strokeWidth={2} color={main ? tones.ink : colors.text} />
          </View>
          <Text
            variant="small"
            color={main ? 'onTone' : 'text'}
            numberOfLines={1}
            maxFontSizeMultiplier={1}
            style={styles.label}>
            {label}
          </Text>
        </PressableScale>
      ))}
      {text ? (
        <Text color="soft" numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.text}>
          {text}
        </Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    minHeight: 58,
    padding: 4,
    gap: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  action: {
    height: 50,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  label: {fontSize: 11, lineHeight: 14},
  disabled: {opacity: 0.4},
  text: {paddingHorizontal: spacing.xl},
});
