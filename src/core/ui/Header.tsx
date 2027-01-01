import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {ChevronLeft} from 'lucide-react-native';
import {spacing} from '../../theme';
import {IconButton} from './IconButton';
import {Text} from './Text';

type Props = {
  title: string;
  /** Leaving a live match is a real action, so a game passes its own. */
  onBack?: () => void;
  /** A game that is over has no arrow: the way out is the `Done` button. */
  over?: boolean;
  /** At the other end, for a page that has something to press up there. */
  children?: React.ReactNode;
};

/** The top of every page that is not a tab: the arrow back, always in the same spot, and the title. */
export function Header({title, onBack, over, children}: Props) {
  const navigation = useNavigation();
  const {t} = useTranslation();
  return (
    <View style={styles.row}>
      {over ? null : (
        <IconButton icon={ChevronLeft} label={t('common.back')} onPress={onBack ?? navigation.goBack} />
      )}
      <Text variant="heading" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // The height is fixed, so the title stays put when the arrow goes.
  row: {height: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  title: {flex: 1},
});
