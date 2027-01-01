import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import {Card, Header, Rule, Screen, Tag, Text, toast} from '../core/ui';
import {haptics} from '../core/haptics';
import type {RootStackParamList} from '../core/navigation';
import {gameRoute} from '../core/rooms/gameRoutes';
import {subscribePlayers} from '../core/rooms/roomService';
import {startGame} from '../core/rooms/startGame';
import type {RoomPlayer} from '../core/rooms/types';
import {GAMES, type GameEntry} from '../games/catalog';
import {radii, spacing, useColors} from '../theme';

const ONLINE = GAMES.filter(g => g.available && gameRoute(g.gameType));

/** The captain picks what to play, and every phone goes there. LobbyScreen does the moving. */
export function GamePickerScreen({route}: NativeStackScreenProps<RootStackParamList, 'GamePicker'>) {
  const {roomId} = route.params;
  const {t} = useTranslation();
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [starting, setStarting] = useState(false);
  useEffect(() => subscribePlayers(roomId, setPlayers), [roomId]);

  async function pick(gameType: string) {
    haptics.tap();
    setStarting(true);
    try {
      await startGame(gameType, roomId, players);
    } catch {
      haptics.error();
      toast.error(t('lobby.errorStart'));
    }
    setStarting(false);
  }

  /** Why you cannot play it with the people who are here. */
  function problem({category, minPlayers = 2}: GameEntry) {
    if (players.length < minPlayers) {
      return t('games.needPlayers', {count: minPlayers});
    }
    return category === 'duel' && players.length > 2 ? t('games.onlyTwo') : null;
  }

  return (
    <Screen>
      <Header title={t('lobby.pickGame')} />
      <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
        <Card style={styles.card}>
          {ONLINE.map((game, i) => (
            <React.Fragment key={game.gameType}>
              {i > 0 ? <Rule /> : null}
              <Game
                game={game}
                problem={problem(game)}
                disabled={starting}
                onPress={() => pick(game.gameType)}
              />
            </React.Fragment>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}

type GameProps = {game: GameEntry; problem: string | null; disabled: boolean; onPress: () => void};

function Game({game: {i18nKey, Icon, category}, problem, disabled, onPress}: GameProps) {
  const {t} = useTranslation();
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(`games.${i18nKey}.title`)}
      accessibilityHint={problem ?? undefined}
      accessibilityState={{disabled: disabled || !!problem}}
      disabled={disabled || !!problem}
      onPress={onPress}
      style={({pressed}) => [styles.game, {opacity: problem ? 0.45 : pressed ? 0.7 : 1}]}>
      <View style={[styles.icon, {backgroundColor: colors.well, borderColor: colors.edge}]}>
        <Icon size={18} strokeWidth={1.75} color={colors.text} />
      </View>
      <View style={styles.words}>
        <Text variant="label">{t(`games.${i18nKey}.title`)}</Text>
        <Text variant="small" color="soft" numberOfLines={1}>
          {problem ?? t(`games.${i18nKey}.tagline`)}
        </Text>
      </View>
      <Tag>{t(`games.audience.${category}`)}</Tag>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: {paddingTop: spacing.sm, paddingBottom: spacing.xl},
  card: {paddingVertical: spacing.sm},
  game: {minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  icon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  words: {flex: 1},
});
