import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Path, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors, countryColors, radii } from '@/constants/theme';

type Segment = { country: string; value: number };

type Props = {
  data: Segment[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerSubLabel?: string;
};

function arcPath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startAngle: number,
  endAngle: number,
) {
  const large = endAngle - startAngle > Math.PI ? 1 : 0;
  const x1 = cx + rOuter * Math.cos(startAngle);
  const y1 = cy + rOuter * Math.sin(startAngle);
  const x2 = cx + rOuter * Math.cos(endAngle);
  const y2 = cy + rOuter * Math.sin(endAngle);
  const x3 = cx + rInner * Math.cos(endAngle);
  const y3 = cy + rInner * Math.sin(endAngle);
  const x4 = cx + rInner * Math.cos(startAngle);
  const y4 = cy + rInner * Math.sin(startAngle);
  return [
    `M ${x1} ${y1}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${x2} ${y2}`,
    `L ${x3} ${y3}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${x4} ${y4}`,
    'Z',
  ].join(' ');
}

export function DonutChart({
  data,
  size = 220,
  thickness = 28,
  centerLabel,
  centerSubLabel,
}: Props) {
  const total = data.reduce((sum, s) => sum + s.value, 0) || 1;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 4;
  const rInner = rOuter - thickness;
  let cursor = -Math.PI / 2;
  const gap = 0.012;

  return (
    <View style={[styles.row, { width: '100%' }]}>
      <Svg width={size} height={size}>
        <Defs>
          {data.map((s) => {
            const base = countryColors[s.country] ?? colors.gold;
            return (
              <LinearGradient
                id={`seg-${s.country}`}
                key={s.country}
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <Stop offset="0%" stopColor={base} stopOpacity={1} />
                <Stop offset="100%" stopColor={base} stopOpacity={0.55} />
              </LinearGradient>
            );
          })}
        </Defs>
        <Circle
          cx={cx}
          cy={cy}
          r={(rOuter + rInner) / 2}
          fill="none"
          stroke={colors.borderSoft}
          strokeWidth={thickness + 2}
          opacity={0.35}
        />
        <G>
          {data.map((s) => {
            const angle = (s.value / total) * Math.PI * 2;
            const start = cursor + gap / 2;
            const end = cursor + angle - gap / 2;
            cursor += angle;
            const d = arcPath(cx, cy, rOuter, rInner, start, end);
            return (
              <Path
                key={s.country}
                d={d}
                fill={`url(#seg-${s.country})`}
                stroke={colors.bg}
                strokeWidth={1.2}
              />
            );
          })}
        </G>
        <Circle
          cx={cx}
          cy={cy}
          r={rInner - 4}
          fill={colors.bg}
          stroke={colors.borderSoft}
          strokeWidth={1}
        />
      </Svg>
      <View style={[styles.center, { width: size, height: size }]}>
        {centerSubLabel ? (
          <Text style={styles.centerSub}>{centerSubLabel}</Text>
        ) : null}
        {centerLabel ? (
          <Text style={styles.centerMain}>{centerLabel}</Text>
        ) : null}
      </View>
    </View>
  );
}

export function DonutLegend({ data }: { data: Segment[] }) {
  const total = data.reduce((sum, s) => sum + s.value, 0) || 1;
  return (
    <View style={legendStyles.wrap}>
      {data.map((s) => {
        const base = countryColors[s.country] ?? colors.gold;
        const pct = (s.value / total) * 100;
        return (
          <View style={legendStyles.row} key={s.country}>
            <View style={legendStyles.left}>
              <View
                style={[legendStyles.swatch, { backgroundColor: base }]}
              />
              <Text style={legendStyles.country}>{s.country}</Text>
            </View>
            <Text style={legendStyles.pct}>{pct.toFixed(1)}%</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerMain: {
    color: colors.textPrimary,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  centerSub: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
});

const legendStyles = StyleSheet.create({
  wrap: {
    width: '100%',
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  swatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  country: {
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  pct: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
});
