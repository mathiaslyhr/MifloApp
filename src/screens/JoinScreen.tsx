import React from 'react';
import {StyleSheet} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import {Header, Screen} from '../core/ui';
import type {RootStackParamList} from '../core/navigation';
import {readCode} from '../core/rooms/readCode';
import {spacing} from '../theme';
import {JoinCode} from './JoinCode';

/** Where a link or a push lands: the code is in the boxes, and you press Join. */
export function JoinScreen({route}: NativeStackScreenProps<RootStackParamList, 'Join'>) {
  const {t} = useTranslation();
  return (
    <Screen top={<Header title={t('join.title')} />} style={styles.body}>
      <JoinCode linked={readCode(route.params?.code ?? '')} now={route.params?.now} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingTop: spacing.lg},
});
