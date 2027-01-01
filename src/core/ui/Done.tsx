import React from 'react';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {Button} from './Button';

/** Ends a game that is over and leads back. Goes with `<Header over>`. */
export function Done({onPress}: {onPress?: () => void}) {
  const navigation = useNavigation();
  const {t} = useTranslation();
  return <Button look="main" label={t('common.done')} onPress={onPress ?? navigation.goBack} />;
}
