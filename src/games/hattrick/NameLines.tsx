import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from '../../core/ui';

/**
 * First name on one line, the rest on the next. The id ('Surname, First') knows
 * where the surname starts, also in "Eric Maxim Choupo-Moting".
 */
export function nameLines({id, name}: {id: string; name: string}): string[] {
  const surname = id.split(',')[0];
  const at = name.endsWith(` ${surname}`) ? name.length - surname.length - 1 : name.indexOf(' ');
  return at > 0 ? [name.slice(0, at), name.slice(at + 1)] : [name];
}

type Props = {
  player: {id: string; name: string};
  /** The room there is, in points. */
  width: number;
  color?: 'text' | 'faint';
  /** On a coloured box. */
  ink?: string;
};

/** A name that never breaks in the middle: a long one is written smaller instead. */
export function NameLines({player, width, color = 'text', ink}: Props) {
  const lines = nameLines(player);
  const longest = Math.max(...lines.map(line => line.length));
  // A letter is about 0.54 of the size wide.
  const fontSize = Math.min(13, Math.max(8, width / (longest * 0.54)));
  return (
    <View style={styles.lines}>
      {lines.map((line, i) => (
        <Text
          key={i}
          variant="small"
          color={color}
          align="center"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          maxFontSizeMultiplier={1}
          style={[{fontSize, lineHeight: 17}, ink ? {color: ink} : null]}>
          {line}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({lines: {alignSelf: 'stretch'}});
