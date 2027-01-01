/** The whole way into a match, for the one who starts it and the one who joins. */
import React from 'react';
import {Alert} from 'react-native';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {NavigationContainer} from '@react-navigation/native';
import {RootNavigator} from '../src/core/navigation';
import {navigationRef} from '../src/core/navigation/navigationRef';
import {readCode} from '../src/core/rooms/readCode';
import {Code, useToastStore} from '../src/core/ui';
import {Board} from '../src/games/hattrick/Board';
import {PlayerPicker} from '../src/games/hattrick/PlayerPicker';
import '../src/core/i18n';

const mockServer = {
  me: 'host',
  room: null as any,
  players: [] as any[],
  onRoom: new Set<(r: any) => void>(),
  onPlayers: new Set<(p: any[]) => void>(),
  onClosed: new Set<(x: object) => void>(),
  leave: jest.fn(async () => {}),
  named: true,
  spots: [] as any[],
  onSpots: new Set<(p: any[]) => void>(),
  onLooks: new Set<(p: any[]) => void>(),
  looked: [] as number[],
};
const mockRoom = (status = 'lobby', gameType = 'unset') => ({
  id: 'r1', code: 'K7QX', hostId: 'host', status, gameType,
});

jest.mock('../src/core/supabase/client', () => ({
  supabase: null,
  ensureSession: async () => mockServer.me,
}));
jest.mock('../src/core/social/socialService', () => {
  const real = jest.requireActual('../src/core/social/socialService');
  return {
    ...real,
    myPlayerName: async () => {
      if (!mockServer.named) {
        throw new real.NoProfileError();
      }
      return 'Mathias';
    },
    createProfile: async () => {
      mockServer.named = true;
    },
  };
});
jest.mock('../src/core/rooms/roomService', () => ({
  ...jest.requireActual('../src/core/rooms/roomService'),
  createRoom: async () => (mockServer.room = mockRoom()),
  joinRoom: async (code: string) => {
    if (code !== 'K7QX') {
      throw new Error('Invalid or closed code');
    }
    return (mockServer.room = mockRoom());
  },
  subscribeRoom: (_: string, cb: any, closed: any) => {
    mockServer.onRoom.add(cb);
    mockServer.onClosed.add(closed);
    cb(mockServer.room);
    return () => {
      mockServer.onRoom.delete(cb);
      mockServer.onClosed.delete(closed);
    };
  },
  subscribePlayers: (_: string, cb: any) => {
    mockServer.onPlayers.add(cb);
    cb(mockServer.players);
    return () => mockServer.onPlayers.delete(cb);
  },
  startBoardGame: async (_: string, game: string, gameState: any) =>
    mockPush({...mockRoom('in_progress', game), gameState}),
  playMove: async (_: string, gameState: any) => mockPush({...mockServer.room, gameState}),
  restartBoardGame: async (_: string, gameState: any) => mockPush({...mockServer.room, gameState}),
  recordGameResults: async () => {},
  returnToLobby: async () => mockPush(mockRoom()),
  leaveRoom: (...a: []) => mockServer.leave(...a),
  subscribeSpots: (_: string, userId: string, cb: any, topic?: string) => {
    if (topic === 'looking') {
      mockServer.onLooks.add(cb);
      return {pick: (spot: number) => mockServer.looked.push(spot), stop: () => mockServer.onLooks.delete(cb)};
    }
    mockServer.onSpots.add(cb);
    cb(mockServer.spots);
    return {
      pick: (spot: number) => {
        mockServer.spots = [
          ...mockServer.spots.filter(p => p.userId !== userId),
          {userId, spot, at: Date.now()},
        ];
        mockServer.onSpots.forEach(f => f(mockServer.spots));
      },
      stop: () => mockServer.onSpots.delete(cb),
    };
  },
}));
function mockPush(room: any) {
  mockServer.room = room;
  mockServer.onRoom.forEach(cb => cb(room));
}

const host = {id: 'p1', userId: 'host', name: 'Mathias', isHost: true, avatarPath: null};
const guest = {id: 'p2', userId: 'guest', name: 'Jonas', isHost: false, avatarPath: null};
const roster = (...players: any[]) =>
  act(async () => {
    mockServer.players = players;
    mockServer.onPlayers.forEach(cb => cb(players));
  });

let tree: ReactTestRenderer.ReactTestRenderer;
const page = () => navigationRef.getCurrentRoute()?.name;
const shown = () => JSON.stringify(tree.toJSON(), (key, value) => (key === 'refreshControl' ? undefined : value));
const button = (label: string) =>
  tree.root.findAll(
    n => !!n.props.onPress && !n.props.disabled && (n.props.label === label || n.props.accessibilityLabel === label),
  ).pop();
const press = (label: string) => act(async () => button(label)?.props.onPress());
const field = () => tree.root.findAll(n => !!n.props.onChangeText).pop()!;
const type = (text: string) => act(async () => field().props.onChangeText(text));
const toJoin = () =>
  act(async () =>
    tree.root
      .findAll(n => n.props.accessibilityRole === 'radio' && !!n.props.onPress)
      .find(n => n.findAll(c => c.props.children === 'Join').length > 0)
      ?.props.onPress(),
  );

beforeEach(async () => {
  Object.assign(mockServer, {me: 'host', players: [host], named: true, spots: [], looked: []});
  mockServer.leave.mockClear();
  useToastStore.setState({toasts: []});
  await open();
});
const open = () =>
  act(async () => {
    tree = ReactTestRenderer.create(
      <NavigationContainer ref={navigationRef}>
        <RootNavigator />
      </NavigationContainer>,
    );
  });
/** Nothing has a size in a test, so give everything one. */
const measure = async () => {
  for (let i = 0; i < 2; i++) {
    await act(async () =>
      tree.root
        .findAll(n => typeof n.type === 'string' && !!n.props.onLayout)
        .forEach(n => n.props.onLayout({nativeEvent: {layout: {x: 0, y: 0, width: 361, height: 560}}})),
    );
  }
};
afterEach(async () => act(async () => tree.unmount()));

test('the host starts a match, a friend joins, and everyone goes in and out together', async () => {
  await press('Start a game');
  expect(page()).toBe('Lobby');
  expect(shown()).toContain('Your game');
  await press('Pick a game');
  expect(page()).toBe('GamePicker');
  // Alone there is nothing to play yet.
  await press('Hattrick');
  expect(page()).toBe('GamePicker');

  await roster(host, guest);
  expect(useToastStore.getState().toasts.map(x => x.message)).toEqual(['Jonas joined']);
  await press('Hattrick');
  expect(page()).toBe('Hattrick');

  await press('Back');
  expect(page()).toBe('Lobby');
  expect(mockServer.leave).not.toHaveBeenCalled();
});

test('Hattrick: a right answer takes the box, a wrong one passes the turn, three in a row wins', async () => {
  await press('Start a game');
  await roster(host, guest);
  await press('Pick a game');
  await press('Hattrick');
  const game = () => mockServer.room.gameState;
  const set = (change: object) =>
    act(async () => mockPush({...mockServer.room, gameState: {...game(), ...change}}));
  const boxes = () =>
    tree.root.findAll(n => !!n.props.onPress && !n.props.disabled && /^Answer /.test(n.props.accessibilityLabel ?? ''));
  const answer = async (cell: number, playerId: string) => {
    await act(async () => tree.root.findByType(Board).props.onPick(cell));
    await act(async () => tree.root.findByType(PlayerPicker).props.onPick(playerId));
  };

  await set({
    rows: ['barcelona', 'real-madrid', 'juventus'].map(clubId => ({kind: 'club', clubId})),
    cols: ['Argentina', 'France', 'Portugal'].map(country => ({kind: 'nationality', country})),
    turnUserId: 'guest',
  });
  expect(shown()).toContain("Jonas's turn");
  expect(boxes()).toHaveLength(0);
  // You can follow which box Jonas has open.
  const look = (spot: number) =>
    act(async () => mockServer.onLooks.forEach(f => f([{userId: 'guest', spot, at: Date.now()}])));
  await look(5);
  expect(shown()).toContain('Real Madrid + Portugal');
  await look(-1);
  expect(shown()).not.toContain('Real Madrid + Portugal');

  await set({turnUserId: 'host'});
  expect(shown()).toContain('Your turn');
  expect(boxes().length).toBeGreaterThan(0);
  await answer(0, 'Ronaldo, Cristiano');
  expect(game().board[0]).toBeNull();
  expect(game().turnUserId).toBe('guest');
  // The others saw the box open and close.
  expect(mockServer.looked).toEqual([0, -1]);
  // Everyone sees what was answered, and where.
  expect(tree.root.findByType(Board).props.verdict).toMatchObject({cell: 0, right: false});
  expect(shown()).toMatch(/Off the post|Over the bar|Saved!|Wide!|Off the bar/);

  for (const [cell, id] of [[0, 'Messi, Lionel'], [1, 'Henry, Thierry'], [2, 'Deco']] as const) {
    await set({turnUserId: 'host'});
    await answer(cell, id);
    expect(game().board[cell]).toEqual({sideId: 'host', footballerId: id});
    expect(tree.root.findByType(Board).props.verdict).toMatchObject({cell, right: true});
  }
  expect(shown()).toContain('You won');
  await press('Next board');
  expect(game().boardNumber).toBe(2);
  expect(game().scores).toEqual({host: 6, guest: 0});
});

test('Hattrick: time runs out, and the host passes for someone who is gone', async () => {
  await press('Start a game');
  await roster(host, guest);
  await press('Pick a game');
  await press('Hattrick');
  const game = () => mockServer.room.gameState;
  const late = (turnUserId: string, ms: number) =>
    act(async () =>
      mockPush({...mockServer.room, gameState: {...game(), turnUserId, turnDeadline: Date.now() - ms}}),
    );
  await late('guest', 1000);
  expect(game().turnUserId).toBe('guest');
  await late('guest', 60_000);
  expect(game().turnUserId).toBe('host');
  await late('host', 1000);
  await act(async () => new Promise(done => setTimeout(done, 600)));
  expect(game().turnUserId).toBe('guest');
});

test('you take a free spot on the pitch, and number twelve sits on the bench', async () => {
  await press('Start a game');
  const squad = Array.from({length: 11}, (_, i) => ({...guest, id: `g${i}`, userId: `g${i}`, name: `Guest ${i}`}));
  await roster(host, guest);
  await measure();
  await press('Play as LW');
  expect(mockServer.spots.find(p => p.userId === 'host').spot).toBe(8);
  expect(button('Play as LW')).toBeUndefined();
  await roster(host, ...squad);
  expect(shown()).toContain('Guest 10');
  expect(shown()).not.toContain('Clara');
});

test('the host is asked before ending it for the others', async () => {
  const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await press('Start a game');
  await roster(host, guest);
  await press('Back');
  expect(page()).toBe('Lobby');
  await act(async () => ask.mock.calls[0][2]?.[1].onPress?.());
  expect(page()).toBe('Tabs');
  expect(mockServer.leave).toHaveBeenCalled();
});

test('a friend types the code on Home and follows the host', async () => {
  mockServer.me = 'guest';
  mockServer.players = [host, guest];
  await toJoin();
  await type('k7qz');
  expect(page()).toBe('Tabs');
  await press('Join');
  expect(page()).toBe('Tabs');
  // It says so and keeps what you typed, so you only change the letter that was wrong.
  expect(shown()).toContain('Wrong code');
  expect(field().props.value).toBe('K7QZ');
  await act(async () => tree.root.findAllByType(Code)[0].props.onPress(3));
  expect(field().props.selection).toEqual({start: 3, end: 4});
  await type('k7qx');
  expect(shown()).not.toContain('Wrong code');
  await press('Join');
  expect(page()).toBe('Lobby');
  expect(shown()).toContain("Mathias's game");
  await measure();
  expect(button('Pick a game')).toBeUndefined();
  expect(shown()).toContain('Waiting for captain');
  expect(shown()).toContain('Bench');

  await act(async () => mockPush(mockRoom('in_progress', 'hattrick')));
  expect(page()).toBe('Hattrick');
  await press('Back');
  await press('Back to the game');
  expect(page()).toBe('Hattrick');
  await act(async () => mockPush(mockRoom()));
  expect(page()).toBe('Lobby');

  await act(async () => mockServer.onClosed.forEach(cb => cb?.({selfIsHost: false})));
  expect(page()).toBe('Tabs');
});

test('opening the link to the match you are in keeps you in it', async () => {
  await press('Start a game');
  await act(async () => navigationRef.navigate('Join', {code: 'K7QX'}));
  expect(page()).toBe('Join');
  await press('Join');
  expect(page()).toBe('Lobby');
  expect(navigationRef.getRootState().routes.map(r => r.name)).toEqual(['Tabs', 'Lobby']);
  expect(mockServer.leave).not.toHaveBeenCalled();
});

test('a link fills in the code, and someone new picks a name on the way', async () => {
  Object.assign(mockServer, {me: 'guest', players: [host, guest], named: false});
  await act(async () => navigationRef.navigate('Join', {code: 'K7QX'}));
  expect(page()).toBe('Join');
  await press('Join');
  expect(page()).toBe('Name');
  await type('Jonas');
  await press('Continue');
  expect(page()).toBe('Lobby');
});

test('a removed player goes back to the front', async () => {
  Object.assign(mockServer, {me: 'guest', players: [host, guest]});
  await act(async () => navigationRef.navigate('Join', {code: 'K7QX'}));
  expect(page()).toBe('Join');
  await press('Join');
  await roster(host);
  expect(page()).toBe('Tabs');
});

test('pulling down listens to the room anew', async () => {
  await press('Start a game');
  const fresh = [host, guest];
  mockServer.players = fresh;
  expect(shown()).toContain('1 joined');
  jest.useFakeTimers();
  const pull = () => tree.root.findAll(n => !!n.props.refreshControl).pop()!.props.refreshControl.props;
  await act(async () => pull().onRefresh());
  expect(pull().refreshing).toBe(true);
  expect(shown()).toContain('2 joined');
  await act(async () => jest.advanceTimersByTimeAsync(10_000));
  expect(pull().refreshing).toBe(false);
  jest.useRealTimers();
});

test('every page scrolls and refreshes through Screen', () => {
  // The app has no Node types, and this is the only place that needs them.
  const {readdirSync, readFileSync} = jest.requireActual<{
    readdirSync: (path: string) => string[];
    readFileSync: (path: string, encoding: string) => string;
  }>('fs');
  const pages = readdirSync('src/screens').filter(f => /(Screen|Tab)\.tsx$/.test(f));
  expect(pages.length).toBeGreaterThan(7);
  pages.forEach(file => {
    const code = readFileSync(`src/screens/${file}`, 'utf8');
    expect([file, /<Screen\b/.test(code), /ScrollView|FlatList/.test(code)]).toEqual([file, true, false]);
  });
});

test('a code is read from what you type or paste', () => {
  expect(readCode(' k7-qx9')).toBe('K7QX');
  expect(readCode('The code is K7QX, or tap to join: https://miflo.dk/join/K7QX')).toBe('K7QX');
});
