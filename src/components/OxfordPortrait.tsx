import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

type Props = {
  width: number;
  height: number;
};

/**
 * Рисованный портрет-заглушка в стиле Оксфорда: силуэт студента в мантии и академической шапочке
 * на фоне арочного окна. Показывается в студенческом билете, пока студент не загрузил своё фото.
 */
export default function OxfordPortrait({ width, height }: Props) {
  return (
    <Svg width={width} height={height} viewBox="0 0 120 150" accessibilityRole="image" accessibilityLabel="Портрет студента">
      <Defs>
        <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1A3557" />
          <Stop offset="1" stopColor="#071626" />
        </LinearGradient>
        <LinearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#E2C68A" />
          <Stop offset="1" stopColor="#B68B40" />
        </LinearGradient>
        <LinearGradient id="gown" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0C2035" />
          <Stop offset="1" stopColor="#02080F" />
        </LinearGradient>
      </Defs>
      {/* Фон и готическое арочное окно */}
      <Rect x="0" y="0" width="120" height="150" fill="url(#bg)" />
      <Path d="M30 150 V62 Q30 22 60 14 Q90 22 90 62 V150 Z" fill="#F8F3E8" opacity={0.08} />
      <Path d="M60 14 V150 M30 70 H90 M30 100 H90" stroke="#D4B77C" strokeWidth={0.8} opacity={0.35} />
      <Path d="M30 150 V62 Q30 22 60 14 Q90 22 90 62 V150" fill="none" stroke="url(#gold)" strokeWidth={1.6} opacity={0.7} />
      {/* Мантия */}
      <Path d="M14 150 Q18 108 42 100 L60 112 L78 100 Q102 108 106 150 Z" fill="url(#gown)" />
      {/* Золотой капюшон-шеврон */}
      <Path d="M42 100 L60 128 L78 100 L70 98 L60 114 L50 98 Z" fill="url(#gold)" />
      {/* Шея и голова */}
      <Rect x="53" y="82" width="14" height="18" rx="5" fill="#E9C9A6" />
      <Ellipse cx="60" cy="70" rx="17" ry="19" fill="#F1D3B3" />
      <Path d="M43 66 Q46 50 60 50 Q74 50 77 66 Q72 58 60 58 Q48 58 43 66 Z" fill="#3B2A1E" />
      {/* Академическая шапочка */}
      <Path d="M30 49 L60 38 L90 49 L60 60 Z" fill="#0C2035" stroke="url(#gold)" strokeWidth={1.2} />
      <Path d="M44 54 V60 Q60 67 76 60 V54 L60 60 Z" fill="#071626" />
      <Path d="M86 50 V68" stroke="url(#gold)" strokeWidth={1.6} strokeLinecap="round" />
      <Circle cx="86" cy="70" r="2.4" fill="url(#gold)" />
      {/* Тонкая золотая рамка */}
      <Rect x="2" y="2" width="116" height="146" rx="10" fill="none" stroke="url(#gold)" strokeWidth={2} />
    </Svg>
  );
}
