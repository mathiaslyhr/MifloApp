/**
 * useCreateParty — the one place that mints a party room and hands off to the
 * Lobby. You show up under your profile name (rename yourself in the lobby by
 * tapping your avatar — that's room-local and never touches the profile); pass
 * a `gameType` to lock the party to a game, or omit it to let the host pick in
 * the lobby.
 *
 * The create → navigate → error-toast dance lives only here so every call
 * site shares the exact behaviour.
 */
import {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {toast} from '../ui';
import {useAppNavigation} from '../navigation';
import {createRoom, BackendUnavailableError} from './roomService';
import {inviteFriends} from '../social/invite';
import type {SocialProfile} from '../social/types';
import {myPlayerName, NoProfileError} from '../social/socialService';

/** A room is created game-less by default; the host picks in the lobby. */
const NO_GAME_YET = 'unset';

export function useCreateParty() {
  const navigation = useAppNavigation();
  const {t} = useTranslation();
  const [busy, setBusy] = useState(false);

  /**
   * `replace` swaps the calling screen for the Lobby instead of pushing over
   * it — used by the game-mode sheet, which must not sit in the stack
   * underneath a live room. `invite` gets the code pushed to their phones.
   */
  async function createParty(
    gameType: string = NO_GAME_YET,
    {replace = false, invite = []}: {replace?: boolean; invite?: readonly SocialProfile[]} = {},
  ) {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const room = await createRoom(gameType, [], 0, await myPlayerName());
      inviteFriends(invite, room.code, t);
      if (replace) {
        navigation.replace('Lobby', {roomId: room.id});
      } else {
        navigation.navigate('Lobby', {roomId: room.id});
      }
    } catch (err) {
      if (err instanceof NoProfileError) {
        navigation.navigate('Name');
        return;
      }
      toast.error(
        err instanceof BackendUnavailableError
          ? t('home.errorUnavailable')
          : t('home.errorCreate'),
      );
    } finally {
      setBusy(false);
    }
  }

  return {createParty, busy};
}
