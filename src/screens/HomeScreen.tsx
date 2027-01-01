import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Settings} from 'lucide-react-native';
import {useAppNavigation} from '../core/navigation';
import {Button, Mark, Screen, Text} from '../core/ui';
import {spacing} from '../theme';

/** A bare front page until the real one is designed: the logo and a way to Settings. */
export function HomeScreen() {
  const navigation = useAppNavigation();
  const {t} = useTranslation();
  return (
    <Screen>
      <View style={styles.middle}>
        <Mark />
        <Text variant="display">{t('common.miflo')}</Text>
        <Button
          icon={Settings}
          label={t('settings.title')}
          onPress={() => navigation.navigate('Settings')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  middle: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl},
});
