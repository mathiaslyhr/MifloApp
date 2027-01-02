import React from 'react';
import {Animated, StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {ChevronLeft} from 'lucide-react-native';
import {DISC, IconButton} from './IconButton';
import {useScrollY} from './scroll';
import {Text} from './Text';

type Props = {
  title: string;
  /** Leaving a live match is a real action, so a game passes its own. */
  onBack?: () => void;
  /** In the middle instead of the title. */
  center?: React.ReactNode;
  /** No arrow: a page with the nav bar, or a game that is over and has the `Done` button. */
  over?: boolean;
  /** One thing in the right corner. */
  right?: React.ReactNode;
};

const HEIGHT = 56;
const AWAY = 48;

/**
 * The top of every page. There is no bar: the arrow floats and stays where it is,
 * and the title in the middle goes up with the page when you scroll.
 */
export function Header({title, onBack, center, over, right}: Props) {
  const navigation = useNavigation();
  const {t} = useTranslation();
  const y = useScrollY();
  const along = {
    opacity: y.interpolate({inputRange: [0, AWAY * 0.7], outputRange: [1, 0], extrapolate: 'clamp'}),
    transform: [
      {translateY: y.interpolate({inputRange: [0, AWAY], outputRange: [0, -AWAY], extrapolate: 'clamp'})},
    ],
  };
  return (
    <View style={styles.row} pointerEvents="box-none">
      <View style={styles.corner}>
        {over ? null : (
          <IconButton icon={ChevronLeft} label={t('common.back')} onPress={onBack ?? navigation.goBack} />
        )}
      </View>
      <Animated.View
        accessible
        accessibilityRole="header"
        accessibilityLabel={title}
        pointerEvents="none"
        style={[styles.center, along]}>
        {center ?? (
          <Text variant="heading" align="center" numberOfLines={1}>
            {title}
          </Text>
        )}
      </Animated.View>
      <View style={styles.corner}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', gap: 12},
  // Both corners take the same room, so the middle is the middle of the page,
  // and the same height, so the arrow never moves, whatever `center` takes.
  corner: {width: DISC, height: HEIGHT, justifyContent: 'center'},
  center: {flex: 1, minHeight: HEIGHT, alignItems: 'center', justifyContent: 'center'},
});
