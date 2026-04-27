import { clientEnv } from '@/lib/env';
import type { Rarity } from '@/data/coins';
import type { Tier } from '@/lib/models';

export type IdentifiedCoin = {
  name: string;
  country: string;
  countryCode: string;
  year: number | null;
  mintMark: string | null;
  denomination: string;
  metal: 'Gold' | 'Silver' | 'Copper' | 'Bronze' | 'Nickel';
  rarity: Rarity;
  monogram: string;
  confidence: number;
  notes: string;
};

export type Pricing = {
  valueLow: number;
  valueHigh: number;
  currency: string;
  grade: string;
  marketContext: string;
  lastKnownDate: string;
};

export type IdentifyResponse = {
  coin: IdentifiedCoin;
  tier: Tier;
  attempts: Array<{ tier: Tier; model: string; confidence: number }>;
};

const validMetals = ['Gold', 'Silver', 'Copper', 'Bronze', 'Nickel'] as const;
const validRarities: Rarity[] = [
  'Common',
  'Uncommon',
  'Scarce',
  'Rare',
  'Legendary',
];

function coerceCoin(raw: any): IdentifiedCoin {
  return {
    name: String(raw?.name ?? 'Unknown coin'),
    country: String(raw?.country ?? 'Unknown'),
    countryCode: String(raw?.countryCode ?? 'UNK'),
    year:
      raw?.year === null || raw?.year === undefined
        ? null
        : Number.isFinite(Number(raw.year))
          ? Number(raw.year)
          : null,
    mintMark: raw?.mintMark ? String(raw.mintMark) : null,
    denomination: String(raw?.denomination ?? ''),
    metal: validMetals.includes(raw?.metal) ? raw.metal : 'Copper',
    rarity: validRarities.includes(raw?.rarity) ? raw.rarity : 'Common',
    monogram: String(raw?.monogram ?? '?').slice(0, 2),
    confidence: Math.min(1, Math.max(0, Number(raw?.confidence) || 0)),
    notes: String(raw?.notes ?? ''),
  };
}

function coercePricing(raw: any): Pricing {
  return {
    valueLow: Math.max(0, Number(raw?.valueLow) || 0),
    valueHigh: Math.max(0, Number(raw?.valueHigh) || 0),
    currency: String(raw?.currency ?? 'USD'),
    grade: String(raw?.grade ?? ''),
    marketContext: String(raw?.marketContext ?? ''),
    lastKnownDate: String(raw?.lastKnownDate ?? ''),
  };
}

export async function identifyCoin(args: {
  base64: string;
  mediaType?: string;
  tier?: Tier;
  autoEscalate?: boolean;
}): Promise<IdentifyResponse> {
  const url = `${clientEnv.apiBaseUrl}/api/identify`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: args.base64,
      mediaType: args.mediaType ?? 'image/jpeg',
      tier: args.tier ?? 'quick',
      autoEscalate: args.autoEscalate !== false,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`identify failed: ${res.status} ${text}`);
  }
  const json = await res.json();
  return {
    coin: coerceCoin(json.coin),
    tier: json.tier,
    attempts: json.attempts ?? [],
  };
}

export async function priceCoin(coin: IdentifiedCoin): Promise<Pricing> {
  const url = `${clientEnv.apiBaseUrl}/api/price`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: coin.name,
      country: coin.country,
      year: coin.year,
      mintMark: coin.mintMark,
      metal: coin.metal,
      denomination: coin.denomination,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`price failed: ${res.status} ${text}`);
  }
  const json = await res.json();
  return coercePricing(json.pricing);
}
