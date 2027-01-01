import React, {useEffect, useRef} from 'react';
import {AccessibilityInfo, Animated, Pressable, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {CircleAlert, CircleCheck} from 'lucide-react-native';
import {motion, radii, screenPadding, spacing, useColors} from '../../../theme';
import {Text} from '../Text';
import {toast as toasts, useToastStore, type Toast} from './toastStore';

/** Toasts drop in under the island. Mounted once, at the root of the app. */
export function ToastHost() {
  const list = useToastStore(s => s.toasts);
  const {top} = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.host, {top: top + spacing.sm}]}>
      {list.map(t => (
        <ToastPill key={t.id} toast={t} />
      ))}
    </View>
  );
}

function ToastPill({toast}: {toast: Toast}) {
  const colors = useColors();
  const shown = useRef(new Animated.Value(0)).current;
  const {id, message, tone, duration} = toast;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(message);
    const fade = (toValue: number) =>
      Animated.timing(shown, {
        toValue,
        duration: motion.duration.base,
        easing: motion.easing.out,
        useNativeDriver: true,
      });
    fade(1).start();
    const timer = setTimeout(() => fade(0).start(() => toasts.dismiss(id)), duration);
    return () => clearTimeout(timer);
  }, [duration, id, message, shown]);

  const Icon = tone === 'error' ? CircleAlert : tone === 'success' ? CircleCheck : null;
  const slide = shown.interpolate({inputRange: [0, 1], outputRange: [-12, 0]});
  return (
    <Animated.View style={{opacity: shown, transform: [{translateY: slide}]}}>
      <Pressable
        onPress={() => toasts.dismiss(id)}
        style={[
          styles.pill,
          {backgroundColor: colors.float, borderColor: colors.edge, shadowColor: colors.shadow},
        ]}>
        {Icon ? (
          <Icon size={18} strokeWidth={2} color={tone === 'error' ? colors.minus : colors.plus} />
        ) : null}
        <Text variant="label" style={styles.message}>
          {message}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {position: 'absolute', left: screenPadding, right: screenPadding, alignItems: 'center', gap: spacing.sm},
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.tile,
    borderWidth: 1,
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: {width: 0, height: 12},
  },
  message: {flexShrink: 1},
});
