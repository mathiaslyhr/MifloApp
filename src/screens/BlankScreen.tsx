import React from 'react';
import {useRoute} from '@react-navigation/native';
import {Header, Screen} from '../core/ui';

/**
 * Stands in for every page that is waiting for its new design, so the routes,
 * deep links and push taps keep landing somewhere. Shows the arrow back and the
 * route's own name ("FriendProfile" reads "Friend Profile").
 */
export function BlankScreen() {
  const {name} = useRoute();
  return (
    <Screen>
      <Header title={name.replace(/([a-z])([A-Z])/g, '$1 $2')} />
    </Screen>
  );
}
