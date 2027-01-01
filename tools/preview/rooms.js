// Stands in for the match server: one list of rooms in localStorage, shared by every open tab.
export * from 'real-room-service';

const me = new URLSearchParams(location.search).get('me') ?? 'You';
const all = () => JSON.parse(localStorage.getItem('rooms') ?? '{}');
const change = (id, edit) => {
  const rooms = all();
  if (rooms[id]) {
    edit(rooms[id], rooms);
    localStorage.setItem('rooms', JSON.stringify(rooms));
  }
};
const player = (roomId, isHost) => ({
  id: `${roomId}-${me}`, roomId, userId: me, name: me, isHost, score: 0,
  joinedAt: new Date().toISOString(), avatarPath: null,
});

export async function createRoom(gameType) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = Array.from({length: 4}, () => abc[Math.floor(Math.random() * abc.length)]).join('');
  const room = {id: code, code, hostId: me, status: 'lobby', gameType, gameState: null};
  localStorage.setItem('rooms', JSON.stringify({...all(), [code]: {room, players: [player(code, true)]}}));
  return room;
}
export async function joinRoom(code) {
  const open = all()[code];
  if (open?.room.status !== 'lobby') {
    throw new Error('Invalid or closed code');
  }
  change(code, r => {
    r.players = [...r.players.filter(p => p.userId !== me), player(code, r.room.hostId === me)];
  });
  return open.room;
}
export async function startBoardGame(id, gameType, gameState) {
  change(id, r => Object.assign(r.room, {status: 'in_progress', gameType, gameState}));
}
const turn = (id, edit) => change(id, r => edit(r.room.gameState, r));
export const playMove = async (id, gameState) => change(id, r => Object.assign(r.room, {gameState}));
export const restartBoardGame = playMove;
export const proposeTie = async id => turn(id, g => Object.assign(g, {tieOffer: {by: me, accepted: [me]}}));
export const respondTie = async (id, yes) =>
  turn(id, g => {
    if (!yes) {
      delete g.tieOffer;
      return;
    }
    g.tieOffer.accepted.push(me);
    if (g.sides.every(s => g.tieOffer.accepted.includes(s.id))) {
      Object.assign(g, {winner: 'tie', tieOffer: null});
    }
  });
export const recordGameResults = async () => {};
export async function returnToLobby(id) {
  change(id, r => Object.assign(r.room, {status: 'lobby', gameState: null}));
}
export async function leaveRoom(id) {
  change(id, (r, rooms) => {
    if (r.room.hostId === me) {
      delete rooms[id];
    } else {
      r.players = r.players.filter(p => p.userId !== me);
    }
  });
}

function watch(id, pick, call, closed) {
  let last;
  const look = () => {
    const open = all()[id];
    if (!open) {
      clearInterval(timer);
      closed?.();
      return;
    }
    const now = JSON.stringify(pick(open));
    if (now !== last) {
      last = now;
      call(JSON.parse(now));
    }
  };
  const timer = setInterval(look, 150);
  look();
  return () => clearInterval(timer);
}
export const subscribeRoom = (id, call, closed) =>
  watch(id, r => r.room, call, () => closed?.({selfIsHost: all()[id]?.room.hostId === me}));
export const subscribePlayers = (id, call) => watch(id, r => r.players, call);

export function subscribeSpots(id, userId, call, topic = 'spots') {
  const stop = watch(id, r => r[topic] ?? [], call);
  const pick = spot =>
    change(id, r => {
      r[topic] = [...(r[topic] ?? []).filter(p => p.userId !== userId), {userId, spot, at: Date.now()}];
    });
  return {pick, stop};
}

// The other games: the room only needs to know which one is on.
export const startOffsideGame = id => startBoardGame(id, 'offside', null);
export const startRedCardGame = id => startBoardGame(id, 'red-card', null);
export const startCultHeroGame = id => startBoardGame(id, 'cult-hero', null);
