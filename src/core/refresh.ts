import {checkForUpdate} from '../data/football/remote/datasetSync';
import {refreshInvites} from './notifications/notificationsStore';
import {refreshFriendRequests} from './social/requestsStore';

/** Long enough to see that something happened, and never stuck when the network is. */
const AT_LEAST = 700;
const AT_MOST = 8000;
const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

/** What pulling down does on every page: invites, requests and new game data, and `also` the page's own. */
export async function refreshAll(also?: () => unknown): Promise<void> {
  const work = [refreshInvites, refreshFriendRequests, checkForUpdate, also].map(async run => run?.());
  await Promise.all([wait(AT_LEAST), Promise.race([Promise.allSettled(work), wait(AT_MOST)])]);
}
