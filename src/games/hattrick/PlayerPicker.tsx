import React, {useDeferredValue, useEffect, useMemo, useRef, useState} from 'react';
import {Image, Modal, StyleSheet, TextInput, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import type {Criterion} from '../../data/football';
import {Header, PressableScale, Screen, Text} from '../../core/ui';
import {curve, radii, spacing, type as scale, tones, useColors} from '../../theme';
import {playerSource, type SearchItem} from '../shared/searchSources';
import {AxisArt} from './AxisArt';
import {criterionLabel} from './grid';
import {NameLines} from './NameLines';

/** Long enough to see the tile turn green or red. */
const SEEN = 550;

type Props = {
  /** What the player has to fit. Nothing chosen means it is closed. */
  asks: {row: Criterion; col: Criterion} | null;
  used: readonly string[];
  /** Your answer. Says whether it was right. */
  onPick: (playerId: string) => boolean;
  onClose: () => void;
};

/** Type a name and tap the player. One tap is your answer, right or wrong. */
export function PlayerPicker({asks, used, onPick, onClose}: Props) {
  const {t} = useTranslation();
  const colors = useColors();
  const [text, setText] = useState('');
  const [answer, setAnswer] = useState<{id: string; right: boolean} | null>(null);
  const wanted = useDeferredValue(text).trim();
  const found = useMemo(
    () => (wanted.length < 2 ? [] : (playerSource(used).search(wanted) as SearchItem[])),
    // An answer must not take its own tile away before you have seen the colour.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wanted],
  );
  const open = asks !== null;
  useEffect(() => {
    setText('');
    setAnswer(null);
  }, [open]);

  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(closing.current), []);
  function pick(id: string) {
    if (!answer) {
      setAnswer({id, right: onPick(id)});
      closing.current = setTimeout(onClose, SEEN);
    }
  }

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <Screen
        top={
          <View style={styles.top}>
            <Header
              title={asks ? `${criterionLabel(asks.row)}, ${criterionLabel(asks.col)}` : ''}
              onBack={onClose}
              center={
                asks ? (
                  <View style={styles.asks}>
                    <View style={styles.ask}>
                      <AxisArt criterion={asks.row} size={30} full />
                    </View>
                    <View style={styles.ask}>
                      <AxisArt criterion={asks.col} size={30} full />
                    </View>
                  </View>
                ) : undefined
              }
            />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={t('hattrick.searchPlaceholder')}
              placeholderTextColor={colors.soft}
              selectionColor={tones.t5}
              accessibilityLabel={t('hattrick.searchPlaceholder')}
              autoFocus
              autoCorrect={false}
              autoComplete="off"
              spellCheck={false}
              style={[
                scale.body,
                styles.field,
                {color: colors.text, backgroundColor: colors.up, borderColor: colors.edge},
              ]}
            />
          </View>
        }
        style={styles.tiles}>
        {found.map(player => {
          const chosen = answer?.id === player.id;
          const verdict = answer?.right ? colors.plus : colors.minus;
          return (
            <PressableScale
              key={player.id}
              accessibilityRole="button"
              accessibilityLabel={player.label}
              onPress={() => pick(player.id)}
              containerStyle={styles.third}
              style={[
                styles.tile,
                {
                  backgroundColor: chosen ? verdict : colors.up,
                  borderColor: chosen ? verdict : colors.frame,
                },
              ]}>
              {player.image ? <Image source={player.image} resizeMode="contain" style={styles.art} /> : null}
              <NameLines
                player={{id: player.id, name: player.label}}
                width={NAME_WIDTH}
                ink={chosen ? colors.page : undefined}
              />
            </PressableScale>
          );
        })}
        {wanted.length >= 2 && found.length === 0 ? (
          <Text color="soft" align="center" style={styles.none}>
            {t('hattrick.noPlayers')}
          </Text>
        ) : null}
      </Screen>
    </Modal>
  );
}

const GAP = spacing.sm;
/** What a name has left of the narrowest tile. */
const NAME_WIDTH = 92;

const styles = StyleSheet.create({
  top: {gap: spacing.md, paddingBottom: spacing.md},
  asks: {flexDirection: 'row'},
  ask: {width: 124, alignItems: 'center'},
  field: {height: 48, paddingHorizontal: spacing.xl, paddingVertical: 0, borderWidth: 1, borderRadius: radii.pill},
  // Three in a row; the gap is padding on each, so the widths always add up.
  tiles: {flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -GAP / 2},
  third: {width: '33.333%', padding: GAP / 2},
  tile: {
    height: 116,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.card,
    ...curve,
  },
  art: {width: 44, height: 44},
  none: {flex: 1, paddingTop: spacing.lg},
});
