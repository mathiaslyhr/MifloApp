import type {BkDimension} from './ballKnowledgeService';
import {getCachedProfile, setFavorites} from './socialService';

/**
 * Save a favourite club or nation. The RPC always writes all three favourites,
 * so the other two are carried over from the cached profile untouched.
 */
export async function saveFavorite(dimension: BkDimension, id: string): Promise<void> {
  const cached = await getCachedProfile();
  await setFavorites({
    playerId: cached?.favoritePlayerId ?? null,
    clubId: dimension === 'club' ? id : cached?.favoriteClubId ?? null,
    nation: dimension === 'nation' ? id : cached?.favoriteNation ?? null,
  });
}
