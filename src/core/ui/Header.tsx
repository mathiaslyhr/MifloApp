import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {ChevronLeft} from 'lucide-react-native';
import {minTapTarget, radii, spacing, useColors} from '../../theme';
import {PressableScale} from './PressableScale';
import {Text} from './Text';

type Props = {title: string; /** Leaving a live match is a real action, so a game passes its own. */ onBack?: () => void};

/** The top of every page that is not a tab: an arrow back and the title. */
export function Header({title, onBack}: Props) {
  const navigation = useNavigation();
  const colors = useColors();
  const {t} = useTranslation();
  return (
    <View style={styles.row}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={onBack ?? navigation.goBack}
        style={[styles.back, {backgroundColor: colors.up, borderColor: colors.edge}]}>
        {/* A chevron's weight sits to the right, so nudge it into the optical centre. */}
        <ChevronLeft size={22} strokeWidth={2.2} color={colors.text} style={styles.chevron} />
      </PressableScale>
      <Text variant="heading" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm},
  back: {
    width: minTapTarget,
    height: minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  chevron: {marginLeft: -2},
  title: {flex: 1},
});
