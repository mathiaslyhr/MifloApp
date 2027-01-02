import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {curve, motion, radii, useColors} from '../../theme';
import {haptics} from '../haptics';
import {PressableScale} from './PressableScale';
import {getReduceMotion} from './reduceMotion';
import {Text} from './Text';

type Props<T extends string> = {
  label: string;
  options: readonly {value: T; label: string}[];
  value: T;
  onChange: (value: T) => void;
  /** In a card the track is a hole down to the page, or it would not show. */
  inCard?: boolean;
};

const PAD = 3;
const LINE = 1;

/** The one switch in the app: pick one of a few. The thumb slides to the choice. */
export function Segments<T extends string>({label, options, value, onChange, inCard}: Props<T>) {
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const at = Math.max(0, options.findIndex(o => o.value === value));
  const slot = (width - (PAD + LINE) * 2) / options.length;
  const x = useRef(new Animated.Value(at)).current;

  useEffect(() => {
    Animated.timing(x, {
      toValue: at,
      duration: getReduceMotion() ? 0 : motion.duration.base,
      easing: motion.easing.out,
      useNativeDriver: true,
    }).start();
  }, [at, x]);

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, {backgroundColor: inCard ? colors.page : colors.track, borderColor: inCard ? colors.off : colors.edge}]}>
      {width > 0 ? (
        <Animated.View
          style={[
            styles.thumb,
            {
              width: slot,
              backgroundColor: colors.thumb,
              transform: [{translateX: Animated.multiply(x, slot)}],
            },
          ]}
        />
      ) : null}
      {options.map(o => (
        <PressableScale
          key={o.value}
          accessibilityRole="radio"
          accessibilityState={{checked: o.value === value}}
          onPress={() => {
            if (o.value !== value) {
              haptics.tap();
              onChange(o.value);
            }
          }}
          containerStyle={styles.slot}
          style={styles.option}>
          <Text variant="label" color={o.value === value ? 'text' : 'soft'} numberOfLines={1}>
            {o.label}
          </Text>
        </PressableScale>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {flexDirection: 'row', height: 48, padding: PAD, borderWidth: LINE, borderRadius: radii.pill, ...curve},
  thumb: {position: 'absolute', left: PAD, top: PAD, bottom: PAD, borderRadius: radii.pill, ...curve},
  slot: {flex: 1},
  option: {height: '100%', alignItems: 'center', justifyContent: 'center'},
});
