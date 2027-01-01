/**
 * @format
 */
import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {NavigationContainer} from '@react-navigation/native';
import {RootNavigator} from '../src/core/navigation';
import {navigationRef} from '../src/core/navigation/navigationRef';
import {useAppearanceStore} from '../src/theme';
// Side-effect: initialize i18next, as App.tsx does.
import '../src/core/i18n';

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

test('the start screen opens', () => {
  expect(JSON.stringify(tree.toJSON())).toContain('Play a mate');
});

test('every other page has an arrow that leads back', async () => {
  const pages = navigationRef.getRootState().routeNames.filter(n => n !== 'Tabs');
  expect(pages.length).toBeGreaterThan(20);
  for (const name of pages) {
    await act(async () => navigationRef.navigate(name as never));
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
