import React, {useDeferredValue, useEffect, useMemo, useRef, useState} from 'react';
import {Image, Modal, StyleSheet, TextInput, View} from 'react-native';
import {Link2} from 'lucide-react-native';
import {useTranslation} from 'react-i18next';
import type {Criterion} from '../../data/football';
import {Header, PressableScale, Screen, Text} from '../../core/ui';
import {curve, radii, spacing, type as scale, tones, useColors} from '../../theme';
import {playerSource, type SearchItem} from '../shared/searchSources';
import {AxisArt} from './AxisArt';
import {criterionLabel} from './grid';
import {NameLines} from './NameLines';

type Props = {
  /** What the player has to fit. Nothing chosen means it is closed. */
  asks: {row: Criterion; col: Criterion} | null;
  used: readonly string[];
  /** Your answer. The board shows whether it was right. */
  onPick: (playerId: string) => void;
  onClose: () => void;
};

/** Type a name and tap the player. One tap is your answer, right or wrong. */
export function PlayerPicker({asks, used, onPick, onClose}: Props) {
  const {t} = useTranslation();
  const colors = useColors();
  const [text, setText] = useState('');
  const wanted = useDeferredValue(text).trim();
  const found = useMemo(
    () => (wanted.length < 2 ? [] : (playerSource(used).search(wanted) as SearchItem[])),
    // The list stands still while the page slides away with your answer on it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wanted],
  );
  const open = asks !== null;
  useEffect(() => {
    if (open) {
      setText('');
    }
  }, [open]);
  // Still shown while it slides away.
  const last = useRef(asks);
  useEffect(() => {
    last.current = asks ?? last.current;
  }, [asks]);
  const shown = asks ?? last.current;

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <Screen
        top={
          <View style={styles.top}>
            <Header
              title={shown ? `${criterionLabel(shown.row)}, ${criterionLabel(shown.col)}` : ''}
              onBack={onClose}
              center={
                shown ? (
                  <View style={styles.asks}>
                    <View style={styles.ask}>
                      <AxisArt criterion={shown.row} size={30} full />
                    </View>
                    <View style={[styles.link, {backgroundColor: colors.up, borderColor: colors.edge}]}>
                      <Link2 size={14} strokeWidth={2} color={colors.soft} />
                    </View>
                    <View style={styles.ask}>
                      <AxisArt criterion={shown.col} size={30} full />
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
        {found.map(player => (
            <PressableScale
              key={player.id}
              accessibilityRole="button"
              accessibilityLabel={player.label}
              onPress={() => onPick(player.id)}
              containerStyle={styles.third}
              style={[
                styles.tile,
                {backgroundColor: colors.up, borderColor: colors.frame},
              ]}>
              {player.image ? <Image source={player.image} resizeMode="contain" style={styles.art} /> : null}
              <NameLines
                player={{id: player.id, name: player.label}}
                width={NAME_WIDTH}
              />
            </PressableScale>
        ))}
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
  asks: {flexDirection: 'row', alignItems: 'center'},
  ask: {width: 112, alignItems: 'center'},
  link: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radii.pill,
  },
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
