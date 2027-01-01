// react-native-web, plus the two things the app uses that it does not have.
import Appearance from 'react-native-web/dist/exports/Appearance';

export * from 'react-native-web';
export const ActionSheetIOS = {};
Appearance.setColorScheme = () => {};
