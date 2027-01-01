import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {BlankScreen} from '../../screens/BlankScreen';
import {StartScreen} from '../../screens/StartScreen';
import {SettingsScreen} from '../../screens/SettingsScreen';
import type {RootStackParamList} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Pages still waiting for their new design. Move a route out of this list when
 * its screen is built. Lobby and the online matches must then turn the swipe
 * back off (`gestureEnabled: false`): leaving a live match is its own action.
 */
const BLANK = [
  'Join',
  'Lobby',
  'GamePicker',
  'GameMode',
  'Hattrick',
  'RedCard',
  'Offside',
  'CultHero',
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
  'Notifications',
  'FriendProfile',
  'HowToPlay',
  'About',
  'MoveToPhone',
] as const satisfies readonly (keyof RootStackParamList)[];

/**
 * The push transition stays at the platform default on purpose: iOS swaps the
 * slide for a cross-dissolve under Reduce Motion, but only while it IS the
 * default. Naming an animation here loses that.
 */
export function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      <Stack.Screen name="Tabs" component={StartScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
      {BLANK.map(name => (
        <Stack.Screen key={name} name={name} component={BlankScreen} />
      ))}
    </Stack.Navigator>
  );
}
