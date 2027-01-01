/**
 * The friend you played last, one against one, and how it stands between you.
 * The server keeps the results (0031); this adds them up.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {BackendUnavailableError} from '../rooms/roomService';
import {avatarUrlFor, fetchFriends} from '../social/socialService';
import {ensureSession, supabase} from '../supabase/client';
import {duelRecord, type DuelGame, type DuelRecord} from './duelRecord';

export type Rival = {name: string; photo: string | null; record: DuelRecord};

const KEY = 'rival';
/** Each friend costs one call, so a very long list only looks at the first ones. */
const MAX_FRIENDS = 20;

/** Every game you and one friend both played, newest first. */
export async function fetchDuels(friendId: string): Promise<DuelGame[]> {
  if (!supabase) {
    throw new BackendUnavailableError();
  }
  await ensureSession();
  const {data, error} = await supabase.rpc('head_to_head', {p_friend: friendId});
  if (error) {
    throw error;
  }
  return ((data ?? []) as any[]).map(row => ({
    playedAt: row.played_at,
    players: row.total_players,
    won: row.mine.is_winner,
    lost: row.theirs.is_winner,
    gameType: row.game_type,
    mine: row.mine.stats ?? null,
    theirs: row.theirs.stats ?? null,
  }));
}

/** The answer from last time, so a page has it at once and offline. */
export async function cachedRival(): Promise<Rival | null> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved ? (JSON.parse(saved) as Rival) : null;
  } catch {
    return null;
  }
}

/** Ask the server. Null when you have not played a friend one against one yet. */
export async function fetchRival(): Promise<Rival | null> {
  const friends = (await fetchFriends()).slice(0, MAX_FRIENDS);
  const all = await Promise.all(
    friends.map(async friend => ({friend, record: duelRecord(await fetchDuels(friend.userId))})),
  );
  const [last] = all
    .filter(x => x.record.games > 0)
    .sort((a, b) => b.record.lastPlayedAt.localeCompare(a.record.lastPlayedAt));
  const rival = last
    ? {
        name: last.friend.displayName,
        photo: avatarUrlFor(last.friend.avatarPath),
        record: last.record,
      }
    : null;
  await AsyncStorage.setItem(KEY, JSON.stringify(rival)).catch(() => {});
  return rival;
}
