import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii, spacing } from '@/constants/theme';
import { CoinThumb } from '@/components/CoinThumb';
import { ScreenHeader } from '@/components/ScreenHeader';
import { DonutChart, DonutLegend } from '@/components/DonutChart';
import {
  coins,
  formatUSD,
  formatUSDFull,
  topByValue,
  totalValueRange,
  valueByCountry,
} from '@/data/coins';

export default function DashboardScreen() {
  const { width } = useWindowDimensions();
  const stageWidth = Math.min(width, 720);
  const totals = totalValueRange();
  const mid = (totals.low + totals.high) / 2;
  const country = valueByCountry();
  const top = topByValue(coins, 5);
  const donutSize = Math.min(240, stageWidth - spacing.xl * 4);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="The Vault"
          title="Portfolio overview"
          subtitle="Your collection at a glance."
        />

        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>Total Estimated Value</Text>
          <Text style={styles.heroValue}>{formatUSDFull(mid)}</Text>
          <View style={styles.heroRange}>
            <Text style={styles.heroRangeText}>
              Range {formatUSDFull(totals.low)} – {formatUSDFull(totals.high)}
            </Text>
            <View style={styles.trendPill}>
              <Ionicons name="trending-up" size={12} color={colors.success} />
              <Text style={styles.trendText}>+4.2% this month</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <Stat label="Coins" value={String(coins.length)} />
            <View style={styles.statSep} />
            <Stat label="Countries" value={String(country.length)} />
            <View style={styles.statSep} />
            <Stat
              label="Avg Value"
              value={formatUSD(mid / coins.length)}
            />
          </View>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Breakdown by Country</Text>
          <View style={styles.donutWrap}>
            <DonutChart
              data={country}
              size={donutSize}
              centerSubLabel="Vault"
              centerLabel={formatUSD(mid)}
            />
          </View>
          <DonutLegend data={country} />
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Top 5 Most Valuable</Text>
            <Text style={styles.sectionLink}>View all</Text>
          </View>
          <View style={{ gap: spacing.sm }}>
            {top.map((coin, idx) => {
              const m = (coin.valueLow + coin.valueHigh) / 2;
              return (
                <View key={coin.id} style={styles.topRow}>
                  <Text style={styles.rank}>{String(idx + 1).padStart(2, '0')}</Text>
                  <CoinThumb monogram={coin.monogram} metal={coin.metal} size={48} />
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={styles.topName} numberOfLines={1}>
                      {coin.name}
                    </Text>
                    <Text style={styles.topMeta}>
                      {coin.country} · {coin.year}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.topValue}>{formatUSDFull(m)}</Text>
                    <Text style={styles.topRange}>
                      {formatUSD(coin.valueLow)}–{formatUSD(coin.valueHigh)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={statStyles.wrap}>
      <Text style={statStyles.value}>{value}</Text>
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

const statStyles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center' },
  value: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  label: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginTop: 2,
  },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: spacing.xxl },

  heroCard: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    padding: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    position: 'relative',
  },
  heroLabel: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  heroValue: {
    color: colors.textPrimary,
    fontSize: 44,
    fontWeight: '700',
    letterSpacing: -1.2,
    marginTop: 6,
  },
  heroRange: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  heroRangeText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(74, 222, 128, 0.08)',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(74, 222, 128, 0.25)',
  },
  trendText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    alignItems: 'center',
  },
  statSep: {
    width: 1,
    height: 28,
    backgroundColor: colors.borderSoft,
  },

  sectionCard: {
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: spacing.md,
  },
  sectionLink: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  donutWrap: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.bgSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  rank: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginRight: spacing.md,
    minWidth: 22,
  },
  topName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  topMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  topValue: {
    color: colors.gold,
    fontSize: 14,
    fontWeight: '700',
  },
  topRange: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
});
