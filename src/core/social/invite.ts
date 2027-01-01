import type {TFunction} from 'i18next';
import {toast} from '../ui';
import {sendPartyInvite} from './socialService';
import type {SocialProfile} from './types';

/** Push the code to the friends you picked. One toast for the ones it reached, one for each it did not. */
export async function inviteFriends(friends: readonly SocialProfile[], code: string, t: TFunction) {
  const reached: string[] = [];
  await Promise.all(
    friends.map(async ({userId, displayName: name}) => {
      const result = await sendPartyInvite(userId, code).catch(() => null);
      if (result?.ok) {
        reached.push(name);
      } else if (result?.reason === 'no_token') {
        toast.neutral(t('invite.unreachableToast', {name}));
      } else {
        toast.error(t('invite.errorSendTo', {name}));
      }
    }),
  );
  if (reached.length > 0) {
    toast.success(
      reached.length === 1
        ? t('invite.sentToast', {name: reached[0]})
        : t('invite.sentMany', {count: reached.length}),
    );
  }
}
