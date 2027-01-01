/** Who won a ranked match, and how it ended, in words. */
import type {TFunction} from 'i18next';
import type {RankedState} from './types';

export function nameFor(state: RankedState | null, userId?: string): string {
  if (!state || !userId) {
    return '';
  }
  return state.players.find(p => p.userId === userId)?.name ?? '';
}

/** Explain how the match ended — a flag, a surrender, a walkout, or the boards. */
export function endReasonLine(
  state: RankedState,
  myUserId: string | null,
  t: TFunction,
): string {
  const me = state.players.find(p => p.userId === myUserId);
  const opp = state.players.find(p => p.userId !== myUserId);
  if (state.endReason === 'boards' || !state.endReason) {
    return t('rankedHattrick.reasonBoards', {
      a: me ? state.scores[me.userId] ?? 0 : 0,
      b: opp ? state.scores[opp.userId] ?? 0 : 0,
    });
  }
  // Whoever isn't the winner lost it.
  const loser =
    state.matchWinner === 'draw' || !state.matchWinner
      ? undefined
      : state.players.find(p => p.userId !== state.matchWinner)?.userId;
  const mine = loser === myUserId;
  const name = nameFor(state, loser);
  switch (state.endReason) {
    case 'timeout':
      return mine
        ? t('rankedHattrick.reasonTimeoutYou')
        : t('rankedHattrick.reasonTimeoutOpp', {name});
    case 'surrender':
      return mine
        ? t('rankedHattrick.reasonSurrenderYou')
        : t('rankedHattrick.reasonSurrenderOpp', {name});
    case 'left':
      return mine
        ? t('rankedHattrick.reasonLeftYou')
        : t('rankedHattrick.reasonLeftOpp', {name});
    default:
      return '';
  }
}
