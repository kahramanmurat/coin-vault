import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radii } from '@/constants/theme';
import type { Rarity } from '@/data/coins';

const palette: Record<Rarity, { bg: string; border: string; fg: string }> = {
  Common: { bg: '#1B1B24', border: '#2E2E3A', fg: '#9B9BAA' },
  Uncommon: { bg: '#1B2A26', border: '#2F4A41', fg: '#7FCBB1' },
  Scarce: { bg: '#2A2620', border: '#4A3F2C', fg: '#D4A86A' },
  Rare: { bg: '#2B1F0F', border: '#5C4314', fg: '#F4D03F' },
  Legendary: { bg: '#2E1219', border: '#6B1F2A', fg: '#FF9FB3' },
};

export function RarityBadge({
  rarity,
  size = 'md',
}: {
  rarity: Rarity;
  size?: 'sm' | 'md';
}) {
  const p = palette[rarity];
  const padV = size === 'sm' ? 3 : 5;
  const padH = size === 'sm' ? 8 : 10;
  const fs = size === 'sm' ? 10 : 11;
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: p.bg,
          borderColor: p.border,
          paddingVertical: padV,
          paddingHorizontal: padH,
        },
      ]}
    >
      <View
        style={[styles.dot, { backgroundColor: p.fg, opacity: 0.9 }]}
      />
      <Text
        style={{
          color: p.fg,
          fontSize: fs,
          fontWeight: '700',
          letterSpacing: 0.6,
          textTransform: 'uppercase',
        }}
      >
        {rarity}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
