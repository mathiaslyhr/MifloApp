import React from 'react';
import {AppRegistry, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import '../../src/core/i18n';
import {RootNavigator} from '../../src/core/navigation';
import {navigationRef} from '../../src/core/navigation/navigationRef';
import {BootSplash, ToastHost} from '../../src/core/ui';
import {loadAppearance, useColors} from '../../src/theme';
import {useNotificationsStore} from '../../src/core/notifications/notificationsStore';
import {useRequestsStore} from '../../src/core/social/requestsStore';

/** `?news`: an invite and a friend request come in while you watch. */
if (new URLSearchParams(location.search).has('news')) {
  const who = name => ({userId: name, displayName: name, avatarPath: null, friendCode: ''});
  const now = () => new Date().toISOString();
  setTimeout(() => useNotificationsStore.getState().setInvites([
    {id: '1', createdAt: now(), profile: who('Victor'), code: 'K7PM', joined: false, joinable: true},
  ]), 4000);
  setTimeout(() => useRequestsStore.getState().setRequests({
    incoming: [{createdAt: now(), profile: who('Clara')}], outgoing: [],
  }), 5600);
}
// The app's own code, drawn by react-native-web. No account, no server.
function Preview() {
  const colors = useColors();
  const [drawn, setDrawn] = React.useState(false);
  React.useEffect(() => {document.body.style.background = colors.page;}, [colors]);
  return (
    <View style={{flex: 1}}>
      {drawn && <NavigationContainer ref={navigationRef} documentTitle={{enabled: false}}><RootNavigator /></NavigationContainer>}
      <BootSplash onDrawn={() => setDrawn(true)} />
      <ToastHost />
    </View>
  );
}
loadAppearance().finally(() => {
  AppRegistry.registerComponent('miflo', () => Preview);
  AppRegistry.runApplication('miflo', {rootTag: document.getElementById('root')});
});
