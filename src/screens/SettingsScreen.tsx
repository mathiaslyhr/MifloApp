import React from 'react';
import {useTranslation} from 'react-i18next';
import {Header, Screen} from '../core/ui';
import {AppearancePicker} from './AppearancePicker';

/** Settings. So far only dark or light; language, haptics and reminders follow. */
export function SettingsScreen() {
  const {t} = useTranslation();
  return (
    <Screen>
      <Header title={t('settings.title')} />
      <AppearancePicker />
    </Screen>
  );
}
