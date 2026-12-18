import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const STAR = 'M512 196 C 542 428, 596 482, 828 512 C 596 542, 542 596, 512 828 C 482 596, 428 542, 196 512 C 428 482, 482 428, 512 196 Z';
const SMALL = 'M0 -60 C 7 -8, 8 -7, 60 0 C 8 7, 7 8, 0 60 C -7 8, -8 7, -60 0 C -8 -7, -7 -8, 0 -60 Z';

/** The Spark logo: a spark of curiosity inside an orbit. Same artwork as the app icon. */
export function SparkLogo({ size = 40, background = true }: { size?: number; background?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 1024 1024" accessibilityLabel="Spark logo">
      <Defs>
        <LinearGradient id="sparkStar" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="0.55" stopColor="#FFE29A" />
          <Stop offset="1" stopColor="#F4A261" />
        </LinearGradient>
        <LinearGradient id="sparkRing" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#2A9D8F" />
          <Stop offset="1" stopColor="#8FD3CC" />
        </LinearGradient>
      </Defs>
      {background ? <Rect width={1024} height={1024} rx={230} fill="#13233A" /> : null}
      <G transform="rotate(-28 512 512)">
        <Ellipse cx={512} cy={512} rx={352} ry={138} fill="none" stroke="url(#sparkRing)" strokeWidth={34} />
      </G>
      <Path d={STAR} fill="url(#sparkStar)" />
      <G transform="translate(772 262)">
        <Path d={SMALL} fill="url(#sparkStar)" />
      </G>
      <Circle cx={246} cy={672} r={30} fill="#E9C46A" />
    </Svg>
  );
}
