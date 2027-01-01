import React, {useEffect, useRef, useState} from 'react';
import {Alert, ScrollView, Share, StyleSheet, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import {CalendarDays, Send, Users, type LucideIcon} from 'lucide-react-native';
import {Button, Header, PressableScale, Rule, Screen, Text, toast} from '../core/ui';
import {JOIN_URL_BASE} from '../core/config';
import {haptics} from '../core/haptics';
import type {RootStackParamList} from '../core/navigation';
import {notifyPartyClosed} from '../core/rooms/connectionStatus';
import {gameRoute} from '../core/rooms/gameRoutes';
import {SPOTS} from '../core/rooms/lineup';
import {leaveRoom} from '../core/rooms/roomService';
import type {RoomPlayer} from '../core/rooms/types';
import {useLineup} from '../core/rooms/useLineup';
import {useRoom} from '../core/rooms/useRoom';
import {spacing, useColors} from '../theme';
import {DEMO_BENCH} from './demoBench';
import {Lineup} from './Lineup';
import {Person} from './Person';

/** Any lower and the names run into the row below. */
const PITCH = 440;
/** The date and the code above the pitch. */
const TOP = 150;
/** The heading of the bench. */
const PEEK = 48;

/**
 * Where a match gathers, for the one who started it and for everyone who joins.
 * It stays under the match itself, so this page is what follows the room: into
 * the match when the host starts, back here when the host ends it, and out to
 * the front when the host leaves.
 */
export function LobbyScreen({navigation, route}: NativeStackScreenProps<RootStackParamList, 'Lobby'>) {
  const {roomId} = route.params;
  const {t, i18n} = useTranslation();
  const [today] = useState(() =>
    new Date().toLocaleDateString(i18n.language, {weekday: 'short', day: 'numeric', month: 'long'}),
  );
  const gone = useRef(false);
  const {room, players, myId, isHost} = useRoom(roomId, selfIsHost => {
    if (!gone.current) {
      gone.current = true;
      notifyPartyClosed(selfIsHost);
      navigation.popToTop();
    }
  });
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

  const numberOf = (player: RoomPlayer) => players.indexOf(player) + 1;
  // Made-up people until the app goes live, see demoBench.ts.
  const seats =
    bench.length > 0
      ? bench.map(p => ({id: p.id, name: p.name, number: numberOf(p), mine: p.userId === myId}))
      : DEMO_BENCH.map((name, i) => ({id: name, name, number: SPOTS.length + 1 + i, mine: false}));

  return (
    <Screen>
      <Header
        title={
          !room || !host ? t('lobby.title') : isHost ? t('lobby.yours') : t('lobby.theirs', {name: host.name})
        }
        onBack={leave}>
        <Button small icon={Send} label={t('lobby.invite')} disabled={!room} onPress={invite} />
      </Header>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.middle}
        onLayout={e => setSpace(e.nativeEvent.layout.height)}>
        {room && myId && players.length > 0 && space > 0 ? (
          <>
            <Rule />
            <View style={styles.facts}>
              <Fact icon={CalendarDays}>{today}</Fact>
              <Fact icon={Users}>{t('lobby.playing', {count: players.length})}</Fact>
            </View>
            <Rule />
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={`${t('lobby.shareCode')}, ${room.code}`}
              onPress={invite}
              style={styles.code}>
              <Text variant="display" maxFontSizeMultiplier={1} style={styles.letters}>
                {room.code}
              </Text>
              <Text color="soft">{t('lobby.code')}</Text>
            </PressableScale>
            <Lineup
              spots={spots}
              numberOf={numberOf}
              myId={myId}
              // The bench peeks out below, so you can see there is more.
              height={Math.max(PITCH, space - TOP - PEEK)}
              onTake={take}
            />
            <View style={styles.bench}>
              <Text variant="heading">{t('lobby.bench')}</Text>
              {seats.map((seat, i) => (
                <React.Fragment key={seat.id}>
                  {i > 0 ? <Rule /> : null}
                  <Person name={seat.name} number={seat.number} tag={seat.mine ? t('lobby.you') : undefined} />
                </React.Fragment>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
      <View style={styles.foot}>
        {running ? (
          <Button look="main" label={t('lobby.rejoin')} onPress={() => navigation.navigate(running, {roomId})} />
        ) : isHost ? (
          <Button
            look="main"
            label={t('lobby.pickGame')}
            onPress={() => navigation.navigate('GamePicker', {roomId})}
          />
        ) : room && myId ? (
          <Text color="soft" align="center" style={styles.waiting}>
            {t('lobby.waiting')}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

function Fact({icon: Icon, children}: {icon: LucideIcon; children: string}) {
  const colors = useColors();
  return (
    <View style={styles.fact}>
      <Icon size={16} strokeWidth={1.75} color={colors.soft} />
      <Text color="soft">{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  middle: {flex: 1},
  facts: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
  },
  fact: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  code: {height: 104, alignItems: 'center', justifyContent: 'center'},
  // The space after the last letter would push the code off centre.
  letters: {letterSpacing: 6, marginRight: -6},
  bench: {paddingVertical: spacing.lg, gap: spacing.md},
  foot: {minHeight: 64, justifyContent: 'flex-end', paddingTop: spacing.md, paddingBottom: spacing.sm},
  waiting: {height: 48, lineHeight: 48},
});
