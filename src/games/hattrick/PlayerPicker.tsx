import React, {useDeferredValue, useEffect, useMemo, useState} from 'react';
import {Image, Modal, StyleSheet, TextInput, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Header, PressableScale, Rule, Screen, Text} from '../../core/ui';
import {radii, spacing, tones, type as scale, useColors} from '../../theme';
import {playerSource, type SearchItem} from '../shared/searchSources';

type Props = {
  /** What the player has to fit. Nothing chosen means it is closed. */
  title: string | null;
  used: readonly string[];
  onPick: (playerId: string) => void;
  onClose: () => void;
};

/** Type a name and tap the player. One tap is your answer, right or wrong. */
export function PlayerPicker({title, used, onPick, onClose}: Props) {
  const {t} = useTranslation();
  const colors = useColors();
  const [text, setText] = useState('');
  const wanted = useDeferredValue(text);
  const found = useMemo(
    () => (wanted.trim().length < 2 ? [] : (playerSource(used).search(wanted) as SearchItem[])),
    [wanted, used],
  );
  useEffect(() => setText(''), [title]);

  return (
    <Modal visible={title !== null} animationType="slide" onRequestClose={onClose}>
      <Screen
        top={
          <View style={styles.top}>
            <Header title={title ?? ''} onBack={onClose} />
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
        }>
        {found.map((player, i) => (
          <React.Fragment key={player.id}>
            {i > 0 ? <Rule /> : null}
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={player.label}
              onPress={() => onPick(player.id)}
              style={styles.row}>
              {player.image ? <Image source={player.image} resizeMode="contain" style={styles.art} /> : null}
              <Text numberOfLines={1} style={styles.name}>
                {player.label}
              </Text>
              <Text variant="small" color="soft">
                {player.subtitle}
              </Text>
            </PressableScale>
          </React.Fragment>
        ))}
        {wanted.trim().length >= 2 && found.length === 0 ? (
          <Text color="soft">{t('hattrick.noPlayers')}</Text>
        ) : null}
      </Screen>
    </Modal>
  );
}

const styles = StyleSheet.create({
  top: {paddingBottom: spacing.md},
  field: {height: 48, paddingHorizontal: spacing.xl, paddingVertical: 0, borderWidth: 1, borderRadius: radii.pill},
  row: {height: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  art: {width: 32, height: 32},
  name: {flex: 1},
});
