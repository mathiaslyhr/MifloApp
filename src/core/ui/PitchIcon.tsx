import React from 'react';
import Svg, {Circle, Path, Rect} from 'react-native-svg';

type Props = {size?: number; strokeWidth?: number; color?: string};

/** A football pitch from above, drawn like the Lucide icons it stands beside. */
export function PitchIcon({size = 24, strokeWidth = 2, color}: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round">
      <Rect x={2} y={4.5} width={20} height={15} rx={2.5} />
      <Path d="M12 4.5v4.5M12 15v4.5M2 9h3v6H2M22 9h-3v6h3" />
      <Circle cx={12} cy={12} r={2.8} />
    </Svg>
  );
}
