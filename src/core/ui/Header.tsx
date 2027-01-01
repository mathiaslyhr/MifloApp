import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {ChevronLeft} from 'lucide-react-native';
import {spacing} from '../../theme';
import {DISC, IconButton} from './IconButton';
import {Text} from './Text';

type Props = {
  title: string;
  /** Leaving a live match is a real action, so a game passes its own. */
  onBack?: () => void;
  /** In the middle instead of the title, with the arrow still to the left. */
  center?: React.ReactNode;
  /** A game that is over has no arrow: the way out is the `Done` button. */
  over?: boolean;
};

/** The top of every page that is not a tab: the arrow back, always in the same spot, and the title. */
export function Header({title, onBack, center, over}: Props) {
  const navigation = useNavigation();
  const {t} = useTranslation();
  return (
    <View style={styles.row}>
      {over ? null : (
        <IconButton icon={ChevronLeft} label={t('common.back')} onPress={onBack ?? navigation.goBack} />
      )}
      {center ? (
        <View accessible accessibilityRole="header" accessibilityLabel={title} style={styles.center}>
          {center}
        </View>
      ) : (
        <Text variant="heading" accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The height is fixed, so the title stays put when the arrow goes.
  row: {height: 56, flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  title: {flex: 1},
  // As much room to the right as the arrow takes, so the middle is the middle of the page.
  center: {flex: 1, alignItems: 'center', marginRight: DISC + spacing.md},
});
