import React, {useState} from 'react';
import {Image, StyleSheet, View} from 'react-native';
import {radii, useColors} from '../../theme';
import {Text} from './Text';

type Props = {name: string; photo?: string | null; size?: number};

/** A person: their photo, or the first letter of their name. */
export function Face({name, photo, size = 44}: Props) {
  const colors = useColors();
  const [broken, setBroken] = useState(false);
  return (
    <View
      accessibilityElementsHidden
      style={[
        styles.face,
        {width: size, height: size, backgroundColor: colors.well, borderColor: colors.edge},
      ]}>
      {photo && !broken ? (
        <Image source={{uri: photo}} onError={() => setBroken(true)} style={styles.photo} />
      ) : (
        <Text variant="heading" maxFontSizeMultiplier={1}>
          {name.trim().charAt(0).toUpperCase()}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  photo: {width: '100%', height: '100%'},
});
