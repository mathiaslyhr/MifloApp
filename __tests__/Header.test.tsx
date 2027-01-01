import React from 'react';
import {act, create, type ReactTestRenderer} from 'react-test-renderer';
import '../src/core/i18n';
import {Done, Header} from '../src/core/ui';

const mockBack = jest.fn();
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useNavigation: () => ({goBack: mockBack}),
}));

let tree: ReactTestRenderer;
const show = (page: React.ReactElement) => act(async () => void (tree = create(page)));
const button = (name: string) =>
  tree.root.findAll(
    // A fragment at the root has no props at all.
    n => !!n.props?.onPress && (n.props.accessibilityLabel === name || n.props.label === name),
  )[0];

beforeEach(() => mockBack.mockClear());
afterEach(() => act(() => tree.unmount()));

test('the arrow leads back', async () => {
  await show(<Header title="Hattrick" />);
  await act(async () => button('Back').props.onPress());
  expect(mockBack).toHaveBeenCalledTimes(1);
});

test('a game that is over has Done instead of the arrow', async () => {
  await show(
    <>
      <Header title="Hattrick" over />
      <Done />
    </>,
  );
  expect(button('Back')).toBeUndefined();
  await act(async () => button('Done').props.onPress());
  expect(mockBack).toHaveBeenCalledTimes(1);
});
