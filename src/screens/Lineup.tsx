import React, {useEffect, useRef, useState} from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {FreeSeat, getReduceMotion, PitchLines, PressableScale, Seat, Text} from '../core/ui';
import {haptics} from '../core/haptics';
import {SPOTS, type Spot} from '../core/rooms/lineup';
import type {RoomPlayer} from '../core/rooms/types';
import {curve, motion, radii, useColors} from '../theme';

const SIZE = 54;
const NAME = 92;

type Props = {
  spots: readonly (RoomPlayer | null)[];
  /** The number someone joined as. */
  numberOf: (player: RoomPlayer) => number;
  myId: string | null;
  height: number;
  onTake: (spot: number) => void;
};

/** The lobby as a team on the pitch. Tap a dashed circle and you glide over there. */
export function Lineup({spots, numberOf, myId, height, onTake}: Props) {
  const {t} = useTranslation();
  const colors = useColors();
  const [width, setWidth] = useState(0);
  const at = ({x, y}: Spot) => ({x: (x / 100) * width, y: (y / 100) * height});
  return (
    <View
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      style={[styles.pitch, {height, backgroundColor: colors.up, borderColor: colors.frame}]}>
      <PitchLines />
      {width === 0
        ? null
        : SPOTS.map((spot, i) => {
            const {x, y} = at(spot);
            return spots[i] ? null : (
              <PressableScale
                key={i}
                accessibilityRole="button"
                accessibilityLabel={t('lobby.takeSpot', {spot: spot.name})}
                onPress={() => {
                  haptics.tap();
                  onTake(i);
                }}
                hitSlop={6}
                to={motion.press.small}
                containerStyle={[styles.free, {left: x - SIZE / 2, top: y - SIZE / 2}]}>
                <FreeSeat size={SIZE} label={spot.name} />
              </PressableScale>
            );
          })}
      {width === 0
        ? null
        : spots.map((player, i) =>
            player ? (
              <Standing key={player.id} player={player} number={numberOf(player)} mine={player.userId === myId} {...at(SPOTS[i])} />
            ) : null,
          )}
    </View>
  );
}

type StandingProps = {player: RoomPlayer; number: number; mine: boolean; x: number; y: number};

function Standing({player, number, mine, x, y}: StandingProps) {
  const {t} = useTranslation();
  const place = useRef(new Animated.ValueXY({x, y})).current;
  const shown = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(place, {
      toValue: {x, y},
      duration: getReduceMotion() ? 0 : motion.duration.slow,
      easing: motion.easing.out,
      useNativeDriver: true,
    }).start();
  }, [place, x, y]);
  useEffect(() => {
    Animated.timing(shown, {
      toValue: 1,
      duration: getReduceMotion() ? 0 : motion.duration.slow,
      easing: motion.easing.spring,
      useNativeDriver: true,
    }).start();
  }, [shown]);

  return (
    <Animated.View
      accessible
      accessibilityLabel={player.isHost ? `${player.name}, ${t('lobby.captain')}` : player.name}
      pointerEvents="none"
      style={[
        styles.standing,
        {
          opacity: shown,
          transform: [
            {translateX: place.x},
            {translateY: place.y},
            {scale: shown.interpolate({inputRange: [0, 1], outputRange: [0.6, 1]})},
          ],
        },
      ]}>
      <Seat size={SIZE} name={player.name} number={number} mine={mine} captain={player.isHost} />
      <Text variant="label" align="center" numberOfLines={1} maxFontSizeMultiplier={1.15} style={styles.name}>
        {player.name}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pitch: {borderRadius: radii.tile, borderWidth: 1, overflow: 'hidden', ...curve},
  free: {position: 'absolute'},
  // The circle's centre sits on the spot; the name hangs below it.
  standing: {position: 'absolute', left: -NAME / 2, top: -SIZE / 2, width: NAME, alignItems: 'center'},
  name: {fontSize: 13, lineHeight: 18, marginTop: 2, width: '100%'},
});
