/**
 * @format
 */
import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {CommonActions, NavigationContainer} from '@react-navigation/native';
import {RootNavigator} from '../src/core/navigation';
import {navigationRef} from '../src/core/navigation/navigationRef';
import {useAppearanceStore} from '../src/theme';
// Side-effect: initialize i18next, as App.tsx does.
import '../src/core/i18n';

jest.mock('../src/core/rooms/roomService', () => ({
  ...jest.requireActual('../src/core/rooms/roomService'),
  subscribeRoom: () => () => {},
  subscribePlayers: () => () => {},
  leaveRoom: async () => {},
}));

type Tree = ReactTestRenderer.ReactTestRenderer;
let tree: Tree;

beforeEach(async () => {
  await act(async () => {
    tree = ReactTestRenderer.create(
      <NavigationContainer ref={navigationRef}>
        <RootNavigator />
      </NavigationContainer>,
    );
  });
});
afterEach(async () => act(async () => tree.unmount()));

const pressable = (match: (props: Record<string, unknown>) => boolean) =>
  tree.root.findAll(n => !!n.props.onPress && match(n.props));

const tabBar = () => pressable(p => p.accessibilityRole === 'tab');
const openTab = () => tabBar().find(n => (n.props.accessibilityState as any).selected)?.props.accessibilityLabel;
const press = (label: string) =>
  act(async () => tabBar().find(n => n.props.accessibilityLabel === label)?.props.onPress());

test('the nav bar goes between Home, Play and Profile', async () => {
  expect(openTab()).toBe('Home');
  await press('Play');
  expect(openTab()).toBe('Play');
  await press('Profile');
  expect(openTab()).toBe('Profile');
  expect(JSON.stringify(tree.toJSON(), (key, value) => (key === 'refreshControl' ? undefined : value))).toContain('Appearance');
  await press('Home');
  expect(JSON.stringify(tree.toJSON(), (key, value) => (key === 'refreshControl' ? undefined : value))).not.toContain('Appearance');
});

test('a tapped push or friend link opens the right page', async () => {
  const go = (params: object) => act(async () => navigationRef.navigate('Tabs', params));
  await go({tab: 'profile', at: 1});
  expect(openTab()).toBe('Profile');
  await go({tab: 'daily', at: 2});
  expect(openTab()).toBe('Home');
  await go({addCode: 'ABC123'});
  expect(openTab()).toBe('Profile');
});

test('every other page has an arrow that leads back', async () => {
  const pages = navigationRef.getRootState().routeNames.filter(n => n !== 'Tabs');
  expect(pages.length).toBeGreaterThan(20);
  for (const name of pages) {
    await act(async () => navigationRef.dispatch(CommonActions.navigate(name, {roomId: 'r'})));
    expect(navigationRef.getCurrentRoute()?.name).toBe(name);
    const [back] = pressable(p => p.accessibilityLabel === 'Back');
    await act(async () => (back.props.onPress as () => void)());
    expect(navigationRef.getCurrentRoute()?.name).toBe('Tabs');
  }
});

test('Settings switches between dark and light', async () => {
  await act(async () => navigationRef.navigate('Settings'));
  const pick = async (label: string) => {
    const option = pressable(p => p.accessibilityRole === 'radio').find(n =>
      n.findAll(c => c.props.children === label).length > 0,
    );
    await act(async () => option?.props.onPress());
  };
  await pick('Light');
  expect(useAppearanceStore.getState().mode).toBe('light');
  await pick('Dark');
  expect(useAppearanceStore.getState().mode).toBe('dark');
});
