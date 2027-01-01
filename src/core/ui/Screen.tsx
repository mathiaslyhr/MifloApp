import React, {useRef, useState} from 'react';
import {
  Keyboard,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import {Edge, SafeAreaView} from 'react-native-safe-area-context';
import {screenPadding, tones, useColors} from '../../theme';
import {haptics} from '../haptics';
import {refreshAll} from '../refresh';

type Props = {
  children?: React.ReactNode;
  /** Stays put above what scrolls: the `Header`, usually. */
  top?: React.ReactNode;
  /** Stays put below it: the page's one button. */
  foot?: React.ReactNode;
  /** Pulling down always refreshes the app's own things. This is what the page adds. */
  onRefresh?: () => unknown;
  /** How high the part that scrolls is, for a page that wants to fill it. */
  onSpace?: (height: number) => void;
  /** Which safe-area edges to inset (defaults to all). */
  edges?: readonly Edge[];
  /** Apply default 16pt side padding (defaults true). */
  padded?: boolean;
  /** For what scrolls. */
  style?: StyleProp<ViewStyle>;
};

/** A stationary press: fingers that move further/longer are scrolls, not taps. */
const TAP_SLOP = 8;
const TAP_MS = 300;

/**
 * Every page in the app. It keeps clear of the island and the home bar, always
 * scrolls, and refreshes when you pull down, so no page has to think about it:
 * put the header in `top`, the button in `foot` and the rest inside.
 *
 * The dismissal listens to the bubbled touch events only — it never enters
 * responder negotiation (a wrapping Touchable steals the gesture and kills
 * ScrollView panning). A short, stationary tap while typing closes the
 * keyboard unless it landed on the focused input itself (cursor moves stay).
 */
export function Screen({
  children,
  top,
  foot,
  onRefresh,
  onSpace,
  edges = ['top', 'left', 'right', 'bottom'],
  padded = true,
  style,
}: Props) {
  const colors = useColors();
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    haptics.tap();
    setRefreshing(true);
    refreshAll(onRefresh).finally(() => setRefreshing(false));
  };
  const touchStart = useRef({x: 0, y: 0, at: 0});
  const side = padded ? {paddingHorizontal: screenPadding} : null;
  return (
    <View
      style={styles.root}
      onTouchStart={e => {
        touchStart.current = {
          x: e.nativeEvent.pageX,
          y: e.nativeEvent.pageY,
          at: Date.now(),
        };
      }}
      onTouchEnd={e => {
        const focused = TextInput.State.currentlyFocusedInput();
        if (!focused) {
          return;
        }
        const {pageX, pageY} = e.nativeEvent;
        const {x, y, at} = touchStart.current;
        const stationary =
          Math.abs(pageX - x) < TAP_SLOP &&
          Math.abs(pageY - y) < TAP_SLOP &&
          Date.now() - at < TAP_MS;
        if (!stationary) {
          return;
        }
        // Taps on the focused field itself move the cursor, not the keyboard.
        focused.measureInWindow((ix, iy, iw, ih) => {
          const insideInput =
            pageX >= ix && pageX <= ix + iw && pageY >= iy && pageY <= iy + ih;
          if (!insideInput) {
            Keyboard.dismiss();
          }
        });
      }}>
      <View style={[StyleSheet.absoluteFill, {backgroundColor: colors.page}]} />
      <SafeAreaView
        edges={edges}
        style={[
          styles.safe,
        ]}>
        {top ? <View style={side}>{top}</View> : null}
        <ScrollView
          alwaysBounceVertical
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={tones.t5}
              colors={[tones.t5]}
              progressBackgroundColor={colors.up}
            />
          }
          onLayout={e => onSpace?.(e.nativeEvent.layout.height)}
          style={styles.scroll}
          contentContainerStyle={[side, style]}>
          {children}
        </ScrollView>
        {foot ? <View style={side}>{foot}</View> : null}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  safe: {flex: 1},
  scroll: {flex: 1},
});
