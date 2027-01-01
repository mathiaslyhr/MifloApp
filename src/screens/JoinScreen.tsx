import React from 'react';
import {StyleSheet, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import {Header, Screen, Text} from '../core/ui';
import type {RootStackParamList} from '../core/navigation';
import {readCode} from '../core/rooms/readCode';
import {spacing} from '../theme';
import {JoinCode} from './JoinCode';

/** Where a link or a push lands: it joins by itself, and only stays if the code does not work. */
export function JoinScreen({route}: NativeStackScreenProps<RootStackParamList, 'Join'>) {
  const {t} = useTranslation();
  return (
    <Screen>
      <Header title={t('join.title')} />
      <View style={styles.body}>
        <JoinCode linked={readCode(route.params?.code ?? '')} />
        <Text color="soft" align="center">
          {t('play.codeHint')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingTop: spacing.xxxl, gap: spacing.xl},
});
