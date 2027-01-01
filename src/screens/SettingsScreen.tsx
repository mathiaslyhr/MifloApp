import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Header, Screen, Segments, Text, toast} from '../core/ui';
import {
  APPEARANCES,
  setAppearance,
  spacing,
  useAppearanceStore,
  type AppearanceMode,
} from '../theme';

/** Settings. So far only dark or light; language, haptics and reminders follow. */
export function SettingsScreen() {
  const {t} = useTranslation();
  const mode = useAppearanceStore(s => s.mode);
  const options = APPEARANCES.map(value => ({value, label: t(`settings.appearance.${value}`)}));

  function pick(next: AppearanceMode) {
    setAppearance(next).catch(() => toast.error(t('settings.errorSave')));
  }

  return (
    <Screen>
      <Header title={t('settings.title')} />
      <View style={styles.group}>
        <Text variant="heading">{t('settings.appearance.title')}</Text>
        <Segments
          label={t('settings.appearance.title')}
          options={options}
          value={mode}
          onChange={pick}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: {gap: spacing.md, paddingTop: spacing.xl},
});
