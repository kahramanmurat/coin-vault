import React, { useRef, useState } from 'react';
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
import { RarityBadge } from '@/components/RarityBadge';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  CameraStage,
  type CameraStageHandle,
} from '@/components/CameraStage';
import { formatUSDFull } from '@/data/coins';
import {
  identifyCoin,
  priceCoin,
  type IdentifiedCoin,
  type Pricing,
} from '@/lib/identifyCoin';
import {
  escalationOrder,
  tierBlurb,
  tierLabel,
  type Tier,
} from '@/lib/models';

type Status =
  | 'idle'
  | 'capturing'
  | 'identifying'
  | 'pricing'
  | 'done'
  | 'error';

export default function ScanScreen() {
  const { width } = useWindowDimensions();
  const stageWidth = Math.min(width, 520);
  const stageInner = Math.round(stageWidth - spacing.xl * 2);

  const cameraRef = useRef<CameraStageHandle>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [tier, setTier] = useState<Tier>('quick');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [coin, setCoin] = useState<IdentifiedCoin | null>(null);
  const [pricing, setPricing] = useState<Pricing | null>(null);
  const [usedTier, setUsedTier] = useState<Tier | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setStatus('idle');
    setImageUri(null);
    setCoin(null);
    setPricing(null);
    setUsedTier(null);
    setError(null);
    cameraRef.current?.reset();
  };

  const runFlow = async (image: {
    base64: string;
    uri: string;
    mediaType: string;
  }) => {
    setImageUri(image.uri);
    setError(null);

    setStatus('identifying');
    let identified: { coin: IdentifiedCoin; tier: Tier };
    try {
      identified = await identifyCoin({
        base64: image.base64,
        mediaType: image.mediaType,
        tier,
        autoEscalate: true,
      });
    } catch (err) {
      setError((err as Error).message);
      setStatus('error');
      return;
    }
    setCoin(identified.coin);
    setUsedTier(identified.tier);

    if (identified.coin.confidence < 0.2) {
      setStatus('done');
      return;
    }

    setStatus('pricing');
    try {
      const p = await priceCoin(identified.coin);
      setPricing(p);
    } catch {
      setPricing(null);
    }
    setStatus('done');
  };

  const handleCapture = async () => {
    if (status === 'identifying' || status === 'pricing') return;
    setStatus('capturing');
    const img = await cameraRef.current?.capture();
    if (!img || !img.base64) {
      setStatus(imageUri ? 'done' : 'idle');
      return;
    }
    await runFlow(img);
  };

  const handleLibrary = async () => {
    if (status === 'identifying' || status === 'pricing') return;
    setStatus('capturing');
    const img = await cameraRef.current?.pickFromLibrary();
    if (!img || !img.base64) {
      setStatus(imageUri ? 'done' : 'idle');
      return;
    }
    await runFlow(img);
  };

  const busy = status === 'identifying' || status === 'pricing';
  const busyLabel =
    status === 'identifying'
      ? 'Identifying coin…'
      : status === 'pricing'
        ? 'Looking up market value…'
        : '';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="Vault Scanner"
          title="Identify a coin"
          subtitle="Center the coin in the gold ring and tap capture."
        />

        <View style={styles.stageWrap}>
          <CameraStage
            ref={cameraRef}
            size={stageInner}
            busy={busy}
            busyLabel={busyLabel}
            capturedUri={imageUri}
            status={status}
          />

          <View style={styles.tierRow}>
            {escalationOrder.map((t) => {
              const active = tier === t;
              return (
                <Pressable
                  key={t}
                  style={[styles.tierChip, active && styles.tierChipActive]}
                  onPress={() => setTier(t)}
                  disabled={busy}
                >
                  <Text
                    style={[
                      styles.tierChipLabel,
                      active && styles.tierChipLabelActive,
                    ]}
                  >
                    {tierLabel[t]}
                  </Text>
                  <Text
                    style={[
                      styles.tierChipBlurb,
                      active && styles.tierChipBlurbActive,
                    ]}
                  >
                    {tierBlurb[t]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.escalateHint}>
            Auto-escalates to a stronger model if confidence is low.
          </Text>

          <View style={styles.captureRow}>
            <Pressable
              style={[styles.iconBtn, busy && styles.btnDisabled]}
              onPress={handleLibrary}
              disabled={busy}
            >
              <Ionicons
                name="image-outline"
                size={22}
                color={busy ? colors.textMuted : colors.textSecondary}
              />
            </Pressable>
            <Pressable
              style={[styles.captureBtn, busy && styles.btnDisabled]}
              onPress={handleCapture}
              disabled={busy}
            >
              <View style={styles.captureInner} />
            </Pressable>
            <Pressable
              style={[styles.iconBtn, !imageUri && styles.btnDisabled]}
              onPress={reset}
              disabled={!imageUri || busy}
            >
              <Ionicons
                name="refresh-outline"
                size={22}
                color={imageUri ? colors.textSecondary : colors.textMuted}
              />
            </Pressable>
          </View>
        </View>

        {status === 'error' ? (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle" size={18} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {coin && (status === 'done' || status === 'pricing') ? (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.resultEyebrow}>
                Match Found{' '}
                {usedTier ? `· ${tierLabel[usedTier]}` : ''}
              </Text>
              <View style={styles.confidence}>
                <View
                  style={[
                    styles.confidenceDot,
                    {
                      backgroundColor:
                        coin.confidence >= 0.7
                          ? colors.success
                          : coin.confidence >= 0.4
                            ? '#FFB04A'
                            : colors.danger,
                    },
                  ]}
                />
                <Text style={styles.confidenceText}>
                  {Math.round(coin.confidence * 100)}% confidence
                </Text>
              </View>
            </View>

            <View style={styles.resultBody}>
              <CoinThumb
                monogram={coin.monogram}
                metal={coin.metal}
                size={72}
              />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={styles.coinName}>{coin.name}</Text>
                <Text style={styles.coinMeta}>
                  {coin.country}
                  {coin.year ? ` · ${coin.year}` : ''}
                  {coin.mintMark ? ` · ${coin.mintMark}` : ''}
                  {' · '}
                  {coin.metal}
                </Text>
                <RarityBadge rarity={coin.rarity} />
              </View>
            </View>

            {coin.notes ? (
              <Text style={styles.notes}>{coin.notes}</Text>
            ) : null}

            <View style={styles.divider} />

            {status === 'pricing' ? (
              <View style={styles.pricingPending}>
                <Ionicons
                  name="pricetag-outline"
                  size={16}
                  color={colors.gold}
                />
                <Text style={styles.pricingPendingText}>
                  Looking up market value…
                </Text>
              </View>
            ) : pricing && pricing.valueHigh > 0 ? (
              <View>
                <View style={styles.valueRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.valueLabel}>
                      Market Value · {pricing.grade || 'typical grade'}
                    </Text>
                    <Text style={styles.valueAmount}>
                      {formatUSDFull(pricing.valueLow)} –{' '}
                      {formatUSDFull(pricing.valueHigh)}
                    </Text>
                  </View>
                  <Pressable style={styles.addBtn}>
                    <Ionicons name="add" size={18} color={colors.bg} />
                    <Text style={styles.addBtnText}>Add</Text>
                  </Pressable>
                </View>
                {pricing.marketContext ? (
                  <Text style={styles.context}>{pricing.marketContext}</Text>
                ) : null}
                {pricing.lastKnownDate ? (
                  <Text style={styles.dataAge}>
                    Pricing as of {pricing.lastKnownDate}
                  </Text>
                ) : null}
              </View>
            ) : (
              <Text style={styles.context}>
                No reliable market price available for this coin.
              </Text>
            )}
          </View>
        ) : null}

        {status === 'idle' && !imageUri ? (
          <View style={styles.hintCard}>
            <Ionicons
              name="information-circle-outline"
              size={18}
              color={colors.gold}
            />
            <Text style={styles.hintText}>
              Pick a tier above. Quick uses Haiku and is cheap; Standard uses
              Sonnet; Expert uses Opus. Low confidence auto-escalates to the
              next tier.
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: spacing.xxl },

  stageWrap: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
  },

  tierRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
    width: '100%',
  },
  tierChip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    gap: 2,
  },
  tierChipActive: {
    borderColor: colors.gold,
    backgroundColor: 'rgba(212, 175, 55, 0.1)',
  },
  tierChipLabel: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  tierChipLabelActive: {
    color: colors.gold,
  },
  tierChipBlurb: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  tierChipBlurbActive: {
    color: colors.goldBright,
  },
  escalateHint: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 8,
    letterSpacing: 0.2,
    textAlign: 'center',
    width: '100%',
  },

  captureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 12,
    marginTop: spacing.xl,
  },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  captureBtn: {
    width: 78,
    height: 78,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 3,
    borderColor: colors.gold,
  },
  captureInner: {
    width: 60,
    height: 60,
    borderRadius: 999,
    backgroundColor: colors.gold,
  },
  btnDisabled: { opacity: 0.5 },

  errorCard: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(248, 113, 113, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.3)',
  },
  errorText: { color: colors.danger, fontSize: 13, flex: 1 },

  hintCard: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(212, 175, 55, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
  },
  hintText: {
    color: colors.textSecondary,
    fontSize: 13,
    flex: 1,
    lineHeight: 19,
  },

  resultCard: {
    marginTop: spacing.xl,
    marginHorizontal: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  resultEyebrow: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  confidence: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  confidenceDot: { width: 8, height: 8, borderRadius: 4 },
  confidenceText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  resultBody: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  coinName: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  coinMeta: { color: colors.textSecondary, fontSize: 13 },
  notes: {
    marginTop: spacing.md,
    color: colors.textSecondary,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 19,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderSoft,
    marginVertical: spacing.lg,
  },

  pricingPending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pricingPendingText: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '600',
  },

  valueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  valueLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  valueAmount: {
    color: colors.gold,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  context: {
    marginTop: spacing.sm,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  dataAge: {
    marginTop: 6,
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.gold,
  },
  addBtnText: {
    color: colors.bg,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.4,
  },
});
