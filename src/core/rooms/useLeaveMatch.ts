import {useState} from 'react';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {toast} from '../ui';
import {returnToLobby} from './roomService';

/** The arrow in a game: a guest goes back to the lobby alone, the host takes everyone. */
export function useLeaveMatch(roomId: string, isHost: boolean) {
  const {t} = useTranslation();
  const navigation = useNavigation();
  const [leaving, setLeaving] = useState(false);
  return async () => {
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
  };
}
