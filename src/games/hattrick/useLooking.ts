import {useEffect, useRef, useState} from 'react';
import type {Pick} from '../../core/rooms/lineup';
import {subscribeSpots} from '../../core/rooms/roomService';

/** No box open. */
const NOWHERE = -1;

/**
 * Which box each player has open right now, so the others can follow along. Only
 * the box: never what they type. It is not saved anywhere.
 */
export function useLooking(roomId: string, myId: string | null, cell: number | null): readonly Pick[] {
  const [looks, setLooks] = useState<readonly Pick[]>([]);
  const channel = useRef<ReturnType<typeof subscribeSpots> | null>(null);
  useEffect(() => {
    if (!myId) {
      return;
    }
    const open = subscribeSpots(roomId, myId, setLooks, 'looking');
    channel.current = open;
    return () => {
      channel.current = null;
      open.stop();
    };
  }, [roomId, myId]);
  // Nothing to tell before you have opened one.
  const told = useRef(NOWHERE);
  useEffect(() => {
    const at = cell ?? NOWHERE;
    if (told.current !== at) {
      told.current = at;
      channel.current?.pick(at);
    }
  }, [cell]);
  return looks;
}
