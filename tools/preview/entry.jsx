import React from 'react';
import {AppRegistry, View} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import '../../src/core/i18n';
import {RootNavigator} from '../../src/core/navigation';
import {navigationRef} from '../../src/core/navigation/navigationRef';
import {BootSplash, ToastHost} from '../../src/core/ui';
import {loadAppearance, useColors} from '../../src/theme';
// The app's own code, drawn by react-native-web. No account, no server.
function Preview() {
  const colors = useColors();
  React.useEffect(() => {document.body.style.background = colors.page;}, [colors]);
  return (
    <View style={{flex: 1}}>
      <NavigationContainer ref={navigationRef} documentTitle={{enabled: false}}><RootNavigator /></NavigationContainer>
      <BootSplash />
      <ToastHost />
    </View>
  );
}
loadAppearance().finally(() => {
  AppRegistry.registerComponent('miflo', () => Preview);
  AppRegistry.runApplication('miflo', {rootTag: document.getElementById('root')});
});
