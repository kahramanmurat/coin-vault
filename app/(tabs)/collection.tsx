import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii, spacing } from '@/constants/theme';
import { CoinThumb } from '@/components/CoinThumb';
import { ScreenHeader } from '@/components/ScreenHeader';
import { coins, formatUSDFull, type Coin } from '@/data/coins';

function CoinCard({ coin, width }: { coin: Coin; width: number }) {
  const mid = (coin.valueLow + coin.valueHigh) / 2;
  return (
    <Pressable style={[styles.card, { width }]}>
      <View style={styles.thumbWrap}>
        <CoinThumb monogram={coin.monogram} metal={coin.metal} size={88} />
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.cardName} numberOfLines={2}>
          {coin.name}
        </Text>
        <View style={styles.cardFooter}>
          <Text style={styles.cardYear}>{coin.year}</Text>
          <Text style={styles.cardValue}>{formatUSDFull(mid)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function CollectionScreen() {
  const { width } = useWindowDimensions();
  const stageWidth = Math.min(width, 720);
  const cols = stageWidth >= 600 ? 3 : 2;
  const gap = spacing.md;
  const horizontalPad = spacing.xl * 2;
  const cardWidth =
    (stageWidth - horizontalPad - gap * (cols - 1)) / cols;

  const filters = ['All', 'USA', 'UK', 'Canada', 'France', 'Mexico'];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="Your Collection"
          title={`${coins.length} coins in vault`}
          subtitle="Curated holdings, valued in USD."
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filters.map((f, i) => (
            <Pressable
              key={f}
              style={[styles.chip, i === 0 && styles.chipActive]}
            >
              <Text
                style={[
                  styles.chipText,
                  i === 0 && styles.chipTextActive,
                ]}
              >
                {f}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.gridWrap}>
          <View
            style={[
              styles.grid,
              { width: stageWidth - horizontalPad, gap },
            ]}
          >
            {coins.map((coin) => (
              <CoinCard key={coin.id} coin={coin} width={cardWidth} />
            ))}
          </View>
        </View>

        <Pressable style={styles.addCoinBtn}>
          <Ionicons name="add-circle-outline" size={18} color={colors.gold} />
          <Text style={styles.addCoinText}>Add new coin</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: spacing.xxl },

  filterRow: {
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
    paddingBottom: spacing.lg,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  chipTextActive: {
    color: colors.bg,
  },

  gridWrap: {
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
  },
  thumbWrap: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  cardBody: {
    width: '100%',
    gap: 8,
  },
  cardName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    minHeight: 34,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  cardYear: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  cardValue: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '700',
  },

  addCoinBtn: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.06)',
  },
  addCoinText: {
    color: colors.gold,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
});
