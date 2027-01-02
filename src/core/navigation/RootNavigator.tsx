import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {BlankScreen} from '../../screens/BlankScreen';
import {GamePickerScreen} from '../../screens/GamePickerScreen';
import {HattrickScreen} from '../../screens/HattrickScreen';
import {JoinScreen} from '../../screens/JoinScreen';
import {LobbyScreen} from '../../screens/LobbyScreen';
import {MatchScreen} from '../../screens/MatchScreen';
import {NameScreen} from '../../screens/NameScreen';
import {NotificationsScreen} from '../../screens/NotificationsScreen';
import {TabsScreen} from '../../screens/TabsScreen';
import {SettingsScreen} from '../../screens/SettingsScreen';
import type {RootStackParamList} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Pages still waiting for their new design. Move a route out of this list when
 * its screen is built. An online match must then turn the swipe back off
 * (`LIVE`): leaving a live match is its own action.
 */
const BLANK = [
  'GameMode',
  'RankedSearch',
  'RankedHattrick',
  'RankedLeaderboard',
  'BallKnowledge',
  'HattrickLocal',
  'HattrickBot',
  'RedCardLocal',
  'OffsideLocal',
  'CultHeroLocal',
  'Scout',
  'TopBins',
  'Journeyman',
  'Teamsheet',
  'Menu',
  'FriendsList',
  'FriendProfile',
  'HowToPlay',
  'About',
  'MoveToPhone',
] as const satisfies readonly (keyof RootStackParamList)[];

/** The online games, all on the same page until they have their own. */
const GAMES = ['RedCard', 'Offside', 'CultHero'] as const;

const LIVE = {gestureEnabled: false} as const;

/**
 * The push transition stays at the platform default on purpose: iOS swaps the
 * slide for a cross-dissolve under Reduce Motion, but only while it IS the
 * default. Naming an animation here loses that.
 */
export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="Tabs" component={TabsScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Join" component={JoinScreen} />
      <Stack.Screen name="Name" component={NameScreen} />
      <Stack.Screen name="Lobby" component={LobbyScreen} options={LIVE} />
      <Stack.Screen name="GamePicker" component={GamePickerScreen} />
      <Stack.Screen name="Hattrick" component={HattrickScreen} options={LIVE} />
      {GAMES.map(name => (
        <Stack.Screen key={name} name={name} component={MatchScreen} options={LIVE} />
      ))}
      {BLANK.map(name => (
        <Stack.Screen key={name} name={name} component={BlankScreen} />
      ))}
    </Stack.Navigator>
  );
}
