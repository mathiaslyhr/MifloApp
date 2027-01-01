import React from 'react';
import {StyleSheet} from 'react-native';
import {useRoute, type RouteProp} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {Arrive, Card, Header, Rule, Screen, Text} from '../core/ui';
import type {RootStackParamList} from '../core/navigation';
import {useLeaveMatch} from '../core/rooms/useLeaveMatch';
import {useRoom} from '../core/rooms/useRoom';
import {spacing} from '../theme';
import {Person} from './Person';

/**
 * Holds the place of the games that are not drawn yet.
 */
export function MatchScreen() {
  const {roomId} = useRoute<RouteProp<RootStackParamList, 'Offside'>>().params ?? {};
  return roomId ? <Match roomId={roomId} /> : <Screen top={<Header title="" />} />;
}

function Match({roomId}: {roomId: string}) {
  const {t} = useTranslation();
  const {players, myId, isHost, refresh} = useRoom(roomId);
  const back = useLeaveMatch(roomId, isHost);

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
