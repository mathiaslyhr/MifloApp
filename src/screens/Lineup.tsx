import React, {useEffect, useRef, useState} from 'react';
import {Animated, Pressable, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Face, getReduceMotion, PitchLines, Text} from '../core/ui';
import {haptics} from '../core/haptics';
import {SPOTS, type Spot} from '../core/rooms/lineup';
import type {RoomPlayer} from '../core/rooms/types';
import {curve, motion, onRim, radii, tones, useColors} from '../theme';

const SIZE = 54;
const NAME = 92;
const BADGE = 20;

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
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={t('lobby.takeSpot', {spot: spot.name})}
                onPress={() => {
                  haptics.tap();
                  onTake(i);
                }}
                hitSlop={6}
                style={({pressed}) => [
                  styles.free,
                  {
                    left: x - SIZE / 2,
                    top: y - SIZE / 2,
                    borderColor: pressed ? tones.t5 : colors.faint,
                    backgroundColor: colors.up,
                  },
                ]}>
                <Text variant="small" color="soft" maxFontSizeMultiplier={1}>
                  {spot.name}
                </Text>
              </Pressable>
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
  const colors = useColors();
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
      <View>
        <Face name={player.name} number={number} size={SIZE} />
        {mine ? <View style={styles.ring} /> : null}
        {player.isHost ? (
          <View style={[styles.captain, {backgroundColor: colors.text, borderColor: colors.up}]}>
            <Text variant="label" maxFontSizeMultiplier={1} style={[styles.c, {color: colors.page}]}>
              C
            </Text>
          </View>
        ) : null}
      </View>
      <Text variant="label" align="center" numberOfLines={1} maxFontSizeMultiplier={1.15} style={styles.name}>
        {player.name}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pitch: {borderRadius: radii.tile, borderWidth: 1, overflow: 'hidden', ...curve},
  free: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  // The circle's centre sits on the spot; the name hangs below it.
  standing: {position: 'absolute', left: -NAME / 2, top: -SIZE / 2, width: NAME, alignItems: 'center'},
  ring: {...StyleSheet.absoluteFill, borderRadius: radii.pill, borderWidth: 2.5, borderColor: tones.t5},
  captain: {
    position: 'absolute',
    top: onRim(SIZE, BADGE),
    right: onRim(SIZE, BADGE),
    width: BADGE,
    height: BADGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  c: {fontSize: 11, lineHeight: 14},
  name: {fontSize: 13, lineHeight: 18, marginTop: 2, width: '100%'},
});
