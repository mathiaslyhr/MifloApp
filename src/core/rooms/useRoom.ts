import {useCallback, useEffect, useRef, useState} from 'react';
import {ensureSession} from '../supabase/client';
import {createConnectionNotifier} from './connectionStatus';
import {subscribePlayers, subscribeRoom} from './roomService';
import type {Room, RoomPlayer} from './types';

/** A room and everyone in it, live. `onClosed` runs when the host has ended it. */
export function useRoom(roomId: string, onClosed?: (selfIsHost?: boolean) => void) {
  const [room, setRoom] = useState<Room | null>(null);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const closed = useRef(onClosed);
  closed.current = onClosed;

  useEffect(() => {
    ensureSession()
      .then(setMyId)
      .catch(() => {});
    // One notifier for both channels, so one outage gives one toast.
    const notify = createConnectionNotifier();
    const stopPlayers = subscribePlayers(roomId, setPlayers, notify);
    const stopRoom = subscribeRoom(
      roomId,
      setRoom,
      ({selfIsHost}) => closed.current?.(selfIsHost),
      notify,
    );
    return () => {
      stopPlayers();
      stopRoom();
    };
  }, [roomId, round]);

  /** Listen anew, which starts with how things are right now. */
  const refresh = useCallback(() => setRound(n => n + 1), []);

  return {room, players, myId, isHost: !!myId && room?.hostId === myId, refresh};
}
