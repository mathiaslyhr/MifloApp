import React, {useState} from 'react';
import {StyleSheet} from 'react-native';
import {useNavigation, useRoute, type RouteProp} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {Arrive, Card, Header, Rule, Screen, Text, toast} from '../core/ui';
import type {RootStackParamList} from '../core/navigation';
import {returnToLobby} from '../core/rooms/roomService';
import {useRoom} from '../core/rooms/useRoom';
import {spacing} from '../theme';
import {Person} from './Person';

/**
 * Everyone in the room lands here at the same moment. The game itself
 * is not drawn yet and goes where the card is now. The arrow takes a guest
 * back to the lobby alone; the host takes everyone.
 */
export function MatchScreen() {
  const {roomId} = useRoute<RouteProp<RootStackParamList, 'Hattrick'>>().params ?? {};
  return roomId ? <Match roomId={roomId} /> : <Screen top={<Header title="" />} />;
}

function Match({roomId}: {roomId: string}) {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const {players, myId, isHost, refresh} = useRoom(roomId);
  const [leaving, setLeaving] = useState(false);

  async function back() {
    if (!isHost) {
      navigation.goBack();
      return;
    }
    if (leaving) {
      return;
    }
    setLeaving(true);
    // LobbyScreen takes every phone back when the room says so.
    await returnToLobby(roomId).catch(() => toast.error(t('common.errorNetwork')));
    setLeaving(false);
  }

  return (
    <Screen top={<Header title={t('match.title')} onBack={back} />} onRefresh={refresh}>
      {players.length > 0 ? (
        <Arrive style={styles.body}>
          <Card style={styles.card}>
            <Text variant="heading">{t('match.soon')}</Text>
            <Rule />
            {players.map((p, i) => (
              <Person
                key={p.id}
                name={p.name}
                number={i + 1}
                tag={p.userId === myId ? t('lobby.you') : undefined}
              />
            ))}
          </Card>
        </Arrive>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingTop: spacing.sm},
  card: {gap: spacing.lg},
});
