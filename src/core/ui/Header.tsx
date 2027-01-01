import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {ChevronLeft} from 'lucide-react-native';
import {spacing} from '../../theme';
import {IconButton} from './IconButton';
import {Text} from './Text';

type Props = {title: string; /** Leaving a live match is a real action, so a game passes its own. */ onBack?: () => void};

/** The top of every page that is not a tab: an arrow back and the title. */
export function Header({title, onBack}: Props) {
  const navigation = useNavigation();
  const {t} = useTranslation();
  return (
    <View style={styles.row}>
      <IconButton icon={ChevronLeft} label={t('common.back')} onPress={onBack ?? navigation.goBack} />
      <Text variant="heading" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm},
  title: {flex: 1},
});
