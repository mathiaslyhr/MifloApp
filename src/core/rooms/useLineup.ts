import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {lineUp, type Pick} from './lineup';
import {subscribeSpots} from './roomService';
import type {RoomPlayer} from './types';

/** Where everyone stands, live, and the way to move yourself. */
export function useLineup(roomId: string, players: readonly RoomPlayer[], myId: string | null) {
  const [picks, setPicks] = useState<Pick[]>([]);
  const channel = useRef<ReturnType<typeof subscribeSpots> | null>(null);

  useEffect(() => {
    if (!myId) {
      return;
    }
    // Keep what you knew about the ones who are silent: they may just be in
    // Messages for a moment, and should not lose their spot for that.
    const open = subscribeSpots(roomId, myId, seen =>
      setPicks(known => {
        const newest = new Map<string, Pick>();
        [...known, ...seen].forEach(pick => {
          if (pick.at >= (newest.get(pick.userId)?.at ?? 0)) {
            newest.set(pick.userId, pick);
          }
        });
        return [...newest.values()];
      }),
    );
    channel.current = open;
    return () => {
      channel.current = null;
      open.stop();
    };
  }, [roomId, myId]);

  const take = useCallback(
    (spot: number) => {
      if (!myId) {
        return;
      }
      // Your own phone moves you at once; the others follow.
      setPicks(now => [...now.filter(p => p.userId !== myId), {userId: myId, spot, at: Date.now()}]);
      channel.current?.pick(spot);
    },
    [myId],
  );

  const {spots, bench} = useMemo(() => lineUp(players, picks), [players, picks]);

  // Hold on to the spot you landed on, so nobody is moved when the next one joins.
  const mine = spots.findIndex(p => p?.userId === myId);
  const held = picks.find(p => p.userId === myId)?.spot;
  useEffect(() => {
    if (mine >= 0 && held !== mine) {
      take(mine);
    }
  }, [mine, held, take]);

  return {spots, bench, take};
}
