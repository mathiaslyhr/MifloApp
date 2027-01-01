import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Segments, Text, toast} from '../core/ui';
import {APPEARANCES, setAppearance, spacing, useAppearanceStore} from '../theme';

/** Dark, light, or whatever the phone is set to. */
export function AppearancePicker() {
  const {t} = useTranslation();
  const mode = useAppearanceStore(s => s.mode);
  return (
    <View style={styles.group}>
      <Text variant="heading">{t('settings.appearance.title')}</Text>
      <Segments
        label={t('settings.appearance.title')}
        options={APPEARANCES.map(value => ({value, label: t(`settings.appearance.${value}`)}))}
        value={mode}
        onChange={next => setAppearance(next).catch(() => toast.error(t('settings.errorSave')))}
      />
    </View>
  );
}

const styles = StyleSheet.create({group: {gap: spacing.md, paddingTop: spacing.xl}});
