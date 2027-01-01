/** The whole way into a match, for the one who starts it and the one who joins. */
import React from 'react';
import {Alert} from 'react-native';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {NavigationContainer} from '@react-navigation/native';
import {RootNavigator} from '../src/core/navigation';
import {navigationRef} from '../src/core/navigation/navigationRef';
import {readCode} from '../src/core/rooms/readCode';
import {useToastStore} from '../src/core/ui';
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
  startBoardGame: async (_: string, game: string) => mockPush(mockRoom('in_progress', game)),
  returnToLobby: async () => mockPush(mockRoom()),
  leaveRoom: (...a: []) => mockServer.leave(...a),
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
const shown = () => JSON.stringify(tree.toJSON());
const button = (label: string) =>
  tree.root.findAll(
    n => !!n.props.onPress && (n.props.label === label || n.props.accessibilityLabel === label),
  ).pop();
const press = (label: string) => act(async () => button(label)?.props.onPress());
const type = (text: string) =>
  act(async () => tree.root.findAll(n => !!n.props.onChangeText).pop()?.props.onChangeText(text));
const toJoin = () =>
  act(async () =>
    tree.root
      .findAll(n => n.props.accessibilityRole === 'radio' && !!n.props.onPress)
      .find(n => n.findAll(c => c.props.children === 'Join').length > 0)
      ?.props.onPress(),
  );

beforeEach(async () => {
  Object.assign(mockServer, {me: 'host', players: [host], named: true});
  mockServer.leave.mockClear();
  useToastStore.setState({toasts: []});
  await act(async () => {
    tree = ReactTestRenderer.create(
      <NavigationContainer ref={navigationRef}>
        <RootNavigator />
      </NavigationContainer>,
    );
  });
});
afterEach(async () => act(async () => tree.unmount()));

test('the host starts a match, a friend joins, and everyone goes in and out together', async () => {
  await press('Start a match');
  expect(page()).toBe('Lobby');
  expect(shown()).toContain('Your match');
  expect(button('Start match')).toBeUndefined();

  await roster(host, guest);
  expect(useToastStore.getState().toasts.map(x => x.message)).toEqual(['Jonas is in']);
  await press('Start match');
  expect(page()).toBe('Hattrick');

  await press('Back');
  expect(page()).toBe('Lobby');
  expect(mockServer.leave).not.toHaveBeenCalled();
});

test('the host is asked before ending it for the others', async () => {
  const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await press('Start a match');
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
  await type('zzzz');
  expect(page()).toBe('Tabs');
  expect(useToastStore.getState().toasts[0].message).toContain("didn't work");
  await type('k7qx');
  expect(page()).toBe('Lobby');
  expect(shown()).toContain("Mathias's match");
  expect(button('Start match')).toBeUndefined();

  await act(async () => mockPush(mockRoom('in_progress', 'hattrick')));
  expect(page()).toBe('Hattrick');
  await press('Back');
  await press('Rejoin game');
  expect(page()).toBe('Hattrick');
  await act(async () => mockPush(mockRoom()));
  expect(page()).toBe('Lobby');

  await act(async () => mockServer.onClosed.forEach(cb => cb?.({selfIsHost: false})));
  expect(page()).toBe('Tabs');
});

test('opening the link to the match you are in keeps you in it', async () => {
  await press('Start a match');
  await act(async () => navigationRef.navigate('Join', {code: 'K7QX'}));
  expect(page()).toBe('Lobby');
  expect(navigationRef.getRootState().routes.map(r => r.name)).toEqual(['Tabs', 'Lobby']);
  expect(mockServer.leave).not.toHaveBeenCalled();
});

test('a link joins by itself, and someone new picks a name on the way', async () => {
  Object.assign(mockServer, {me: 'guest', players: [host, guest], named: false});
  await act(async () => navigationRef.navigate('Join', {code: 'K7QX'}));
  expect(page()).toBe('Name');
  await type('Jonas');
  await press('Continue');
  expect(page()).toBe('Lobby');
});

test('a removed player goes back to the front', async () => {
  Object.assign(mockServer, {me: 'guest', players: [host, guest]});
  await act(async () => navigationRef.navigate('Join', {code: 'K7QX'}));
  await roster(host);
  expect(page()).toBe('Tabs');
});

test('a code is read from what you type or paste', () => {
  expect(readCode(' k7-qx9')).toBe('K7QX');
  expect(readCode('The code is K7QX, or tap to join: https://miflo.dk/join/K7QX')).toBe('K7QX');
});
