import React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import '../src/core/i18n';
import {useBootStore} from '../src/core/ui';
import {StartScreen} from '../src/screens/StartScreen';
import type {Rival} from '../src/core/stats/rival';

const mockCached = jest.fn<Promise<Rival | null>, []>();
const mockFetch = jest.fn<Promise<Rival | null>, []>();
jest.mock('../src/core/stats/rival', () => ({
  cachedRival: () => mockCached(),
  fetchRival: () => mockFetch(),
}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (run: () => void) => require('react').useEffect(run, [run]),
}));
jest.mock('../src/core/navigation', () => ({useAppNavigation: () => ({navigate: jest.fn()})}));

const jonas: Rival = {
  name: 'Jonas',
  photo: null,
  record: {games: 3, you: 2, them: 1, lastFive: ['win', 'loss', 'win'], lastPlayedAt: '2027-01-01'},
};

let tree: ReactTestRenderer;
const open = async () => {
  await act(async () => {
    tree = create(<StartScreen />);
  });
  return JSON.stringify(tree.toJSON());
};

beforeEach(() => useBootStore.setState({phase: 'done'}));
afterEach(() => act(() => tree.unmount()));

test('shows the friend you played last', async () => {
  mockCached.mockResolvedValue(null);
  mockFetch.mockResolvedValue(jonas);
  expect(await open()).toContain('You lead Jonas');
});

test('keeps what it knew when there is no connection', async () => {
  mockCached.mockResolvedValue(jonas);
  mockFetch.mockRejectedValue(new Error('offline'));
  expect(await open()).toContain('You lead Jonas');
});

test('a new player sees five empty spots, not somebody else', async () => {
  mockCached.mockResolvedValue(null);
  mockFetch.mockRejectedValue(new Error('offline'));
  expect(await open()).toContain('Ready for kick-off');
});
