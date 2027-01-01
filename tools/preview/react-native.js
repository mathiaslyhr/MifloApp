// react-native-web, plus the two things the app uses that it does not have.
import React from 'react';
import {ActivityIndicator} from 'react-native-web';
import Appearance from 'react-native-web/dist/exports/Appearance';

export * from 'react-native-web';
export const ActionSheetIOS = {};
Appearance.setColorScheme = () => {};

// react-native-web has no pull to refresh. Here you scroll up at the top, and the page moves like on iOS.
export function RefreshControl({refreshing, onRefresh, tintColor, children}) {
  const wheel = e => {
    const at = e.currentTarget.querySelector('[data-pull] > div')?.scrollTop ?? 0;
    if (e.deltaY < -40 && at <= 0 && !refreshing) {
      onRefresh();
    }
  };
  return (
    <div onWheel={wheel} style={{flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column'}}>
      <div style={{height: refreshing ? 60 : 0, overflow: 'hidden', transition: 'height .3s', display: 'grid', placeItems: 'center'}}>
        <ActivityIndicator color={tintColor} />
      </div>
      <div data-pull="" style={{flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column'}}>{children}</div>
    </div>
  );
}
