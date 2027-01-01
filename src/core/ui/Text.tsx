import React from 'react';
import {Text as RNText, type TextProps, type TextStyle} from 'react-native';
import {tones, type TypeVariant, type as scale, useColors} from '../../theme';

type Props = TextProps & {
  variant?: TypeVariant;
  /** `onTone` is for text on top of the purple gradient. */
  color?: 'text' | 'soft' | 'faint' | 'plus' | 'minus' | 'warn' | 'info' | 'onTone';
  align?: TextStyle['textAlign'];
};

/**
 * All text in the app. Takes a type variant and a colour role, so no screen
 * sets a font, a size or a hex. Numbers are always tabular.
 */
export function Text({variant = 'body', color = 'text', align, style, ...rest}: Props) {
  const colors = useColors();
  return (
    <RNText
      // Everything scales with Dynamic Type. A board with fixed cells passes its own cap.
      maxFontSizeMultiplier={1.5}
      {...rest}
      style={[
        scale[variant],
        {
          color: color === 'onTone' ? tones.ink : colors[color],
          fontVariant: ['tabular-nums'],
          textAlign: align,
        },
        style,
      ]}
    />
  );
}
