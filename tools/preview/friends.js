// Made-up friends, from localStorage. Inviting them always works and reaches nobody.
export * from 'real-social-service';

export const fetchFriends = async () => JSON.parse(localStorage.getItem('friends') ?? '[]');
export const sendPartyInvite = async () => ({ok: true});
