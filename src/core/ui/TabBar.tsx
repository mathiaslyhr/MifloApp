import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {motion, radii, useColors} from '../../theme';
import {haptics} from '../haptics';
import {PressableScale} from './PressableScale';
import {getReduceMotion} from './reduceMotion';
import {Text} from './Text';

type TabIcon = React.ComponentType<{size?: number; strokeWidth?: number; color?: string}>;

type Props<T extends string> = {
  tabs: readonly {value: T; label: string; icon: TabIcon}[];
  value: T;
  onChange: (value: T) => void;
};

const PAD = 4;
const SLOT = 80;
const HEIGHT = 50;

/** How much room a tab page keeps free at the bottom, on top of the home bar. */
export const TAB_BAR_SPACE = HEIGHT + PAD * 2 + 16;

/** Floats above the home bar. The pill glides to the page you pick. */
export function TabBar<T extends string>({tabs, value, onChange}: Props<T>) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const at = Math.max(0, tabs.findIndex(tab => tab.value === value));
  const x = useRef(new Animated.Value(at * SLOT)).current;

  useEffect(() => {
    Animated.timing(x, {
      toValue: at * SLOT,
      duration: getReduceMotion() ? 0 : motion.duration.slow,
      easing: motion.easing.out,
      useNativeDriver: true,
    }).start();
  }, [at, x]);

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          marginBottom: Math.max(insets.bottom - 10, 12),
          backgroundColor: colors.float,
          borderColor: colors.edge,
        },
      ]}>
      <Animated.View
        style={[styles.pill, {backgroundColor: colors.tab, transform: [{translateX: x}]}]}
      />
      {tabs.map(({value: tab, label, icon: Icon}) => {
        const on = tab === value;
        return (
          <PressableScale
            key={tab}
            to={motion.press.small}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{selected: on}}
            onPress={() => {
              if (!on) {
                haptics.tap();
                onChange(tab);
              }
            }}
            style={styles.tab}>
            <Icon size={20} strokeWidth={2} color={on ? colors.text : colors.soft} />
            <Text variant="small" color={on ? 'text' : 'soft'} maxFontSizeMultiplier={1} style={styles.label}>
              {label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignSelf: 'center',
    padding: PAD,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  pill: {
    position: 'absolute',
    left: PAD,
    top: PAD,
    width: SLOT,
    height: HEIGHT,
    borderRadius: radii.pill,
  },
  tab: {width: SLOT, height: HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 2},
  label: {fontSize: 11, lineHeight: 14},
});
