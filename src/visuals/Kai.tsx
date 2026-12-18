import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { useClock, useReduceMotion } from './Stage';

export type KaiMood = 'happy' | 'think' | 'wow' | 'proud' | 'oops';

/**
 * Kai: Spark's original guide character. A young inventor-scientist with
 * goggles, a lab coat and a habit of saying "Let's test it!".
 */
export function KaiFigure({ mood = 'happy', t = 0, talking = false }: { mood?: KaiMood; t?: number; talking?: boolean }) {
  const blink = (t % 3.6) > 3.45 ? 0.15 : 1;
  const bob = Math.sin(t * 2) * 1.2;
  const skin = '#F1C7A1';
  const hair = '#24304D';
  const brow = mood === 'think' ? 'M38,36 L46,35 M54,34 L62,32' : mood === 'oops' ? 'M38,33 L46,36 M54,36 L62,33' : 'M38,35 Q42,32 46,34 M54,34 Q58,32 62,35';
  const open = talking ? 1 + 4 * Math.abs(Math.sin(t * 11) * Math.sin(t * 4.3 + 1)) : 0;
  const mouth = talking ? <Ellipse cx={50} cy={56.5} rx={5} ry={open} fill="#7A2E2E" /> :
    mood === 'wow' ? <Ellipse cx={50} cy={57} rx={4} ry={5} fill="#7A2E2E" /> :
    mood === 'think' ? <Path d="M45,57 Q50,55 56,57" stroke="#7A2E2E" strokeWidth={2} fill="none" strokeLinecap="round" /> :
    mood === 'oops' ? <Path d="M44,58 Q50,54 56,58" stroke="#7A2E2E" strokeWidth={2} fill="none" strokeLinecap="round" /> :
    <Path d="M42,54 Q50,63 58,54 Z" fill="#7A2E2E" />;
  return (
    <G transform={`translate(0 ${bob})`}>
      {/* lab coat */}
      <Path d="M18,100 Q20,74 50,72 Q80,74 82,100 Z" fill="#FFFFFF" stroke="#C9D4D3" strokeWidth={1} />
      <Path d="M42,72 L50,90 L58,72 Z" fill="#2A9D8F" />
      <Path d="M42,72 L36,100 M58,72 L64,100" stroke="#C9D4D3" strokeWidth={1.2} />
      <Rect x={64} y={82} width={7} height={9} rx={1} fill="#E9F1F0" stroke="#C9D4D3" strokeWidth={0.8} />
      <Rect x={66} y={79} width={2} height={6} fill="#F4A261" />
      {/* neck + head */}
      <Rect x={45} y={62} width={10} height={12} fill={skin} />
      <Ellipse cx={50} cy={46} rx={21} ry={22} fill={skin} />
      <Ellipse cx={29} cy={48} rx={3.5} ry={5} fill={skin} />
      <Ellipse cx={71} cy={48} rx={3.5} ry={5} fill={skin} />
      {/* hair: swept, messy, original design */}
      <Path d="M28,44 Q26,22 44,18 Q48,10 58,15 Q70,14 72,26 Q78,32 72,44 Q70,32 62,30 Q56,36 46,30 Q38,36 30,34 Z" fill={hair} />
      <Path d="M56,16 Q64,14 66,22 Q60,20 56,24 Z" fill="#2A9D8F" />
      {/* goggles pushed up */}
      <Rect x={28} y={26} width={44} height={5} rx={2.5} fill="#E9C46A" />
      <Circle cx={41} cy={27} r={6.5} fill="#BDE0FE" stroke="#264653" strokeWidth={2} />
      <Circle cx={59} cy={27} r={6.5} fill="#BDE0FE" stroke="#264653" strokeWidth={2} />
      <Circle cx={39} cy={25} r={1.8} fill="#FFFFFF" opacity={0.9} />
      <Circle cx={57} cy={25} r={1.8} fill="#FFFFFF" opacity={0.9} />
      {/* face */}
      <Path d={brow} stroke={hair} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <G transform={`translate(0 ${45 * (1 - blink)}) scale(1 ${blink})`}>
        <Ellipse cx={42} cy={45} rx={3} ry={3.8} fill="#1B1B2F" />
        <Ellipse cx={58} cy={45} rx={3} ry={3.8} fill="#1B1B2F" />
        <Circle cx={43} cy={43.6} r={1.1} fill="#FFFFFF" />
        <Circle cx={59} cy={43.6} r={1.1} fill="#FFFFFF" />
      </G>
      <Ellipse cx={36} cy={52} rx={3} ry={1.8} fill="#E8998D" opacity={0.6} />
      <Ellipse cx={64} cy={52} rx={3} ry={1.8} fill="#E8998D" opacity={0.6} />
      {mouth}
      {mood === 'proud' ? <Path d="M76,20 l2,5 5,1 -4,3 1,5 -4,-3 -4,3 1,-5 -4,-3 5,-1 z" fill="#E9C46A" /> : null}
      {mood === 'think' ? <G><Circle cx={80} cy={22} r={2} fill="#9FB0C4" /><Circle cx={86} cy={14} r={3} fill="#9FB0C4" /></G> : null}
    </G>
  );
}

/** Animated Kai avatar. */
export function Kai({ mood = 'happy', size = 56, talking = false, bg = '#DDEDEA' }: { mood?: KaiMood; size?: number; talking?: boolean; bg?: string }) {
  const reduce = useReduceMotion();
  const t = useClock(!reduce || talking);
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Rect x={0} y={0} width={100} height={100} rx={28} fill={bg} />
        <KaiFigure mood={mood} t={t} talking={talking} />
      </Svg>
    </View>
  );
}
