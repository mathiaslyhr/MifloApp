import React, {useEffect, useRef, useState} from 'react';
import {Alert, ScrollView, Share, StyleSheet, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import {Send} from 'lucide-react-native';
import {Button, Header, PressableScale, Rule, Screen, Text, toast} from '../core/ui';
import {JOIN_URL_BASE} from '../core/config';
import {haptics} from '../core/haptics';
import type {RootStackParamList} from '../core/navigation';
import {notifyPartyClosed} from '../core/rooms/connectionStatus';
import {gameRoute} from '../core/rooms/gameRoutes';
import {leaveRoom, startBoardGame} from '../core/rooms/roomService';
import type {RoomPlayer} from '../core/rooms/types';
import {useLineup} from '../core/rooms/useLineup';
import {useRoom} from '../core/rooms/useRoom';
import {createIndividualState} from '../games/hattrick/engine';
import {generateGrid} from '../games/hattrick/grid';
import {spacing} from '../theme';
import {Lineup} from './Lineup';
import {Person} from './Person';

/** Any lower and the names run into the row below. */
const PITCH = 440;

/**
 * Where a match gathers, for the one who started it and for everyone who joins.
 * It stays under the match itself, so this page is what follows the room: into
 * the match when the host starts, back here when the host ends it, and out to
 * the front when the host leaves.
 */
export function LobbyScreen({navigation, route}: NativeStackScreenProps<RootStackParamList, 'Lobby'>) {
  const {roomId} = route.params;
  const {t} = useTranslation();
  const gone = useRef(false);
  const {room, players, myId, isHost} = useRoom(roomId, selfIsHost => {
    if (!gone.current) {
      gone.current = true;
      notifyPartyClosed(selfIsHost);
      navigation.popToTop();
    }
  });
  const [starting, setStarting] = useState(false);
  const {spots, bench, take} = useLineup(roomId, players, myId);
  const [space, setSpace] = useState(0);
  const host = players.find(p => p.isHost);
  const running = room?.status === 'in_progress' ? gameRoute(room.gameType) : undefined;

  // However you leave this page, you leave the match. The host leaving ends it for everyone.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', () => {
        gone.current = true;
        leaveRoom(roomId).catch(() => {});
      }),
    [navigation, roomId],
  );

  // Everyone follows the room in and out of the match, the host too.
  const inMatch = useRef(false);
  useEffect(() => {
    if (running && !inMatch.current) {
      inMatch.current = true;
      haptics.success();
      navigation.navigate(running, {roomId});
    } else if (room?.status === 'lobby' && inMatch.current) {
      inMatch.current = false;
      navigation.popTo('Lobby', {roomId});
    }
    if (room) {
      setStarting(false);
    }
  }, [room, running, navigation, roomId]);

  // Say who came and who went. The first list is who was already here.
  const before = useRef<RoomPlayer[]>([]);
  useEffect(() => {
    const was = before.current;
    before.current = players;
    if (!myId || was.length === 0 || gone.current) {
      return;
    }
    if (!players.some(p => p.userId === myId)) {
      if (was.some(p => p.userId === myId)) {
        gone.current = true;
        toast.neutral(t('lobby.kicked'));
        navigation.popToTop();
      }
      return;
    }
    players
      .filter(p => p.userId !== myId && !was.some(w => w.userId === p.userId))
      .forEach(p => {
        haptics.tap();
        toast.success(t('lobby.playerJoined', {name: p.name}));
      });
    was
      .filter(w => !players.some(p => p.userId === w.userId))
      .forEach(w => toast.neutral(t('lobby.playerLeft', {name: w.name})));
  }, [players, myId, navigation, t]);

  function leave() {
    if (!isHost || players.length < 2) {
      navigation.goBack();
      return;
    }
    Alert.alert(t('lobby.endTitle'), t('lobby.endBody'), [
      {text: t('common.cancel'), style: 'cancel'},
      {text: t('lobby.end'), style: 'destructive', onPress: () => navigation.goBack()},
    ]);
  }

  function invite() {
    if (room) {
      Share.share({
        message: t('lobby.shareMessage', {code: room.code, link: `${JOIN_URL_BASE}/${room.code}`}),
      }).catch(() => {});
    }
  }

  async function start() {
    setStarting(true);
    try {
      const roster = players.map(p => ({userId: p.userId, name: p.name}));
      await startBoardGame(roomId, 'hattrick', createIndividualState(generateGrid(), roster));
    } catch {
      haptics.error();
      toast.error(t('lobby.errorStart'));
      setStarting(false);
    }
  }

  const enough = players.length > 1;
  return (
    <Screen>
      <Header
        title={
          !room || !host ? t('lobby.title') : isHost ? t('lobby.yours') : t('lobby.theirs', {name: host.name})
        }
        onBack={leave}
      />
      <View style={styles.code}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('lobby.shareCode')}
          onPress={invite}
          disabled={!room}>
          <Text variant="display" maxFontSizeMultiplier={1} style={styles.letters}>
            {room?.code ?? ''}
          </Text>
        </PressableScale>
        <Button
          look={isHost && !enough ? 'main' : 'quiet'}
          icon={Send}
          label={t('lobby.invite')}
          disabled={!room}
          onPress={invite}
        />
      </View>
      <View style={styles.middle} onLayout={e => setSpace(e.nativeEvent.layout.height)}>
        {myId && players.length > 0 && space > 0 ? (
          <ScrollView showsVerticalScrollIndicator={false} scrollEnabled={bench.length > 0 || space < PITCH}>
            <Lineup
              spots={spots}
              myId={myId}
              // With a bench, the first of them peeks out below.
              height={Math.max(PITCH, bench.length > 0 ? space - 110 : space)}
              onTake={take}
            />
            {bench.length > 0 ? (
              <View style={styles.bench}>
                <Text variant="heading">{t('lobby.bench')}</Text>
                {bench.map((p, i) => (
                  <React.Fragment key={p.id}>
                    {i > 0 ? <Rule /> : null}
                    <Person player={p} tag={p.userId === myId ? t('lobby.you') : undefined} />
                  </React.Fragment>
                ))}
              </View>
            ) : null}
          </ScrollView>
        ) : null}
      </View>
      <View style={styles.foot}>
        {running ? (
          <Button look="main" label={t('lobby.rejoin')} onPress={() => navigation.navigate(running, {roomId})} />
        ) : isHost && enough ? (
          <Button
            look="main"
            label={starting ? t('lobby.starting') : t('lobby.start')}
            disabled={starting}
            onPress={start}
          />
        ) : room && myId ? (
          <Text color="soft" align="center">
            {isHost ? t('lobby.alone') : t('lobby.waitingFor', {name: host?.name ?? ''})}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  code: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.md,
  },
  letters: {fontSize: 36, lineHeight: 44, letterSpacing: 4},
  middle: {flex: 1},
  bench: {paddingVertical: spacing.lg, gap: spacing.md},
  foot: {minHeight: 64, justifyContent: 'flex-end', paddingTop: spacing.md, paddingBottom: spacing.sm},
});
