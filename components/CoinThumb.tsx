import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import { colors } from '@/constants/theme';

type Props = {
  size?: number;
  monogram: string;
  metal?: 'Gold' | 'Silver' | 'Copper' | 'Bronze' | 'Nickel';
};

const metalPalette: Record<string, [string, string, string]> = {
  Gold: ['#FCE38A', '#D4AF37', '#7B5E14'],
  Silver: ['#E8E8EE', '#B5B5BF', '#5C5C66'],
  Copper: ['#E0A876', '#B87333', '#5C3A18'],
  Bronze: ['#D4A878', '#8C6A4A', '#3E2C1A'],
  Nickel: ['#D8DCE0', '#9BA0A8', '#4D5158'],
};

export function CoinThumb({ size = 64, monogram, metal = 'Gold' }: Props) {
  const [light, mid, dark] = metalPalette[metal] ?? metalPalette.Gold;
  const half = size / 2;
  const fontSize = Math.round(size * 0.42);
  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient
            id={`coin-${metal}`}
            cx="35%"
            cy="30%"
            rx="80%"
            ry="80%"
          >
            <Stop offset="0%" stopColor={light} stopOpacity={1} />
            <Stop offset="55%" stopColor={mid} stopOpacity={1} />
            <Stop offset="100%" stopColor={dark} stopOpacity={1} />
          </RadialGradient>
          <RadialGradient
            id={`rim-${metal}`}
            cx="50%"
            cy="50%"
            rx="50%"
            ry="50%"
          >
            <Stop offset="85%" stopColor={dark} stopOpacity={0} />
            <Stop offset="100%" stopColor={dark} stopOpacity={0.9} />
          </RadialGradient>
        </Defs>
        <Circle
          cx={half}
          cy={half}
          r={half - 1}
          fill={`url(#coin-${metal})`}
          stroke={dark}
          strokeWidth={1}
        />
        <Circle
          cx={half}
          cy={half}
          r={half - 1}
          fill={`url(#rim-${metal})`}
        />
        <Circle
          cx={half}
          cy={half}
          r={half - Math.max(4, size * 0.08)}
          fill="none"
          stroke={dark}
          strokeOpacity={0.45}
          strokeWidth={1}
        />
      </Svg>
      <View style={[styles.label, { width: size, height: size }]}>
        <Text
          style={{
            fontSize,
            fontWeight: '700',
            color: dark,
            textShadowColor: light,
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 0,
          }}
        >
          {monogram}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
