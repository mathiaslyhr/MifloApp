import React from 'react';
import {
  Animated,
  Pressable,
  StyleProp,
  ViewStyle,
  PressableProps,
} from 'react-native';
import {usePressScale} from './usePressScale';

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Layout style for the outer `Pressable` itself — needed when the control
   * must flex/stretch inside its parent (the animated wrapper can't do that). */
  containerStyle?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  /** How small it gets. */
  to?: number;
};

/**
 * A `Pressable` wrapped in the shared press. Drop-in for any
 * control that should share the one interaction language. Style goes on the
 * animated wrapper; children render inside.
 */
export function PressableScale({
  style,
  containerStyle,
  children,
  onPressIn,
  onPressOut,
  to,
  ...rest
}: Props) {
  const press = usePressScale(to);
  return (
    <Pressable
      style={containerStyle}
      onPressIn={e => {
        press.onPressIn();
        onPressIn?.(e);
      }}
      onPressOut={e => {
        press.onPressOut();
        onPressOut?.(e);
      }}
      {...rest}>
      <Animated.View style={[style, press.animatedStyle]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
