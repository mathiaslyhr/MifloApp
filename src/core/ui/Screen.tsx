import React, {useEffect, useRef, useState} from 'react';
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
import {Edge, SafeAreaView, useSafeAreaInsets} from 'react-native-safe-area-context';
import {screenPadding, spacing, tones, useColors} from '../../theme';
import {haptics} from '../haptics';
import {refreshAll} from '../refresh';

type Props = {
  children?: React.ReactNode;
  /** Stays when you scroll, and comes along when you pull down: the `Header`, usually. */
  top?: React.ReactNode;
  /** Floats at the bottom, over what scrolls: a `FloatBar`. */
  foot?: React.ReactNode;
  /** Pulling down always refreshes the app's own things. This is what the page adds. */
  onRefresh?: () => unknown;
  /** The height between `top` and `foot`, for a page that wants to fill it. */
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
  const [height, setHeight] = useState(0);
  const [topHeight, setTopHeight] = useState(0);
  const touchStart = useRef({x: 0, y: 0, at: 0});
  const insets = useSafeAreaInsets();
  const [footHeight, setFootHeight] = useState(0);
  // Pages run all the way down behind the home bar; the end of them stays clear of it.
  const footUp = Math.max(insets.bottom - 10, 12);
  const below = foot ? footUp + footHeight + spacing.lg : edges.includes('bottom') ? insets.bottom : 0;
  useEffect(() => {
    if (height > 0 && (!top || topHeight > 0)) {
      onSpace?.(height - topHeight - below);
    }
    // Only when a size changes; `top` and `onSpace` are new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height, topHeight, below]);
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
        edges={edges.filter(edge => edge !== 'bottom')}
        style={styles.safe}>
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
          // The top is part of what you pull, so the spinner comes out right under
          // the island and everything moves with it, as on Apple's pages with a large
          // title. Scrolling the other way it stays.
          stickyHeaderIndices={top ? [0] : undefined}
          onLayout={e => setHeight(e.nativeEvent.layout.height)}
          contentContainerStyle={{paddingBottom: below}}
          style={styles.scroll}>
          {top ? (
            <View
              onLayout={e => setTopHeight(e.nativeEvent.layout.height)}
              style={[side, {backgroundColor: colors.page}]}>
              {top}
            </View>
          ) : null}
          <View style={[side, style]}>{children}</View>
        </ScrollView>
      </SafeAreaView>
      {foot ? (
        <View
          pointerEvents="box-none"
          onLayout={e => setFootHeight(e.nativeEvent.layout.height)}
          style={[styles.foot, side, {bottom: footUp}]}>
          {foot}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  safe: {flex: 1},
  scroll: {flex: 1},
  foot: {position: 'absolute', left: 0, right: 0},
});
