import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useNavigation, useRoute, type RouteProp} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {Arrive, Header, Screen, Squad, Text, toast} from '../core/ui';
import type {RootStackParamList} from '../core/navigation';
import {returnToLobby} from '../core/rooms/roomService';
import {useRoom} from '../core/rooms/useRoom';
import {avatarUrlFor} from '../core/social/socialService';
import {spacing} from '../theme';

/**
 * Kick-off: everyone in the room lands here at the same moment. The game itself
 * is not drawn yet and goes where the players stand now. The arrow takes a guest
 * back to the lobby alone; the host takes everyone.
 */
export function MatchScreen() {
  const {roomId} = useRoute<RouteProp<RootStackParamList, 'Hattrick'>>().params ?? {};
  return roomId ? <Match roomId={roomId} /> : <Screen><Header title="" /></Screen>;
}

function Match({roomId}: {roomId: string}) {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const {players, myId, isHost} = useRoom(roomId);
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
    <Screen>
      <Header title={t('lobby.title')} onBack={back} />
      <View style={styles.middle}>
        <Arrive>
          <Text variant="display" align="center">
            {t('match.kickoff')}
          </Text>
        </Arrive>
        <Squad
          players={players.map(p => ({
            id: p.id,
            name: p.name,
            photo: avatarUrlFor(p.avatarPath),
            note: p.userId === myId ? t('lobby.you') : undefined,
          }))}
        />
        <Arrive order={4}>
          <Text color="soft" align="center">
            {t('match.soon')}
          </Text>
        </Arrive>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: {flex: 1, justifyContent: 'center', gap: spacing.xxl, paddingBottom: spacing.xxxl},
});
