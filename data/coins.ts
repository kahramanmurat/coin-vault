export type Rarity = 'Common' | 'Uncommon' | 'Scarce' | 'Rare' | 'Legendary';

export type Coin = {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  year: number;
  metal: 'Gold' | 'Silver' | 'Copper' | 'Bronze' | 'Nickel';
  valueLow: number;
  valueHigh: number;
  rarity: Rarity;
  monogram: string;
};

export const coins: Coin[] = [
  {
    id: 'c-001',
    name: '1909-S VDB Lincoln Cent',
    country: 'United States',
    countryCode: 'USA',
    year: 1909,
    metal: 'Copper',
    valueLow: 1200,
    valueHigh: 1800,
    rarity: 'Rare',
    monogram: 'L',
  },
  {
    id: 'c-002',
    name: '1916-D Mercury Dime',
    country: 'United States',
    countryCode: 'USA',
    year: 1916,
    metal: 'Silver',
    valueLow: 850,
    valueHigh: 1200,
    rarity: 'Rare',
    monogram: 'M',
  },
  {
    id: 'c-003',
    name: 'Morgan Silver Dollar',
    country: 'United States',
    countryCode: 'USA',
    year: 1881,
    metal: 'Silver',
    valueLow: 45,
    valueHigh: 75,
    rarity: 'Common',
    monogram: '$',
  },
  {
    id: 'c-004',
    name: '1877 Indian Head Cent',
    country: 'United States',
    countryCode: 'USA',
    year: 1877,
    metal: 'Copper',
    valueLow: 950,
    valueHigh: 1400,
    rarity: 'Scarce',
    monogram: 'I',
  },
  {
    id: 'c-005',
    name: 'British Gold Sovereign',
    country: 'United Kingdom',
    countryCode: 'UK',
    year: 1899,
    metal: 'Gold',
    valueLow: 480,
    valueHigh: 560,
    rarity: 'Uncommon',
    monogram: 'V',
  },
  {
    id: 'c-006',
    name: 'Canadian Voyageur Dollar',
    country: 'Canada',
    countryCode: 'Canada',
    year: 1935,
    metal: 'Silver',
    valueLow: 80,
    valueHigh: 130,
    rarity: 'Common',
    monogram: 'C',
  },
  {
    id: 'c-007',
    name: 'Napoleon III 20 Francs',
    country: 'France',
    countryCode: 'France',
    year: 1865,
    metal: 'Gold',
    valueLow: 320,
    valueHigh: 420,
    rarity: 'Uncommon',
    monogram: 'N',
  },
  {
    id: 'c-008',
    name: 'Mexican 8 Reales',
    country: 'Mexico',
    countryCode: 'Mexico',
    year: 1810,
    metal: 'Silver',
    valueLow: 180,
    valueHigh: 260,
    rarity: 'Common',
    monogram: '8',
  },
];

export const totalValueRange = (list: Coin[] = coins) =>
  list.reduce(
    (acc, c) => ({
      low: acc.low + c.valueLow,
      high: acc.high + c.valueHigh,
    }),
    { low: 0, high: 0 },
  );

export const valueByCountry = (list: Coin[] = coins) => {
  const map = new Map<string, number>();
  for (const c of list) {
    const mid = (c.valueLow + c.valueHigh) / 2;
    map.set(c.countryCode, (map.get(c.countryCode) ?? 0) + mid);
  }
  return Array.from(map.entries())
    .map(([country, value]) => ({ country, value }))
    .sort((a, b) => b.value - a.value);
};

export const topByValue = (list: Coin[] = coins, n = 5) =>
  [...list]
    .sort(
      (a, b) =>
        (b.valueLow + b.valueHigh) / 2 - (a.valueLow + a.valueHigh) / 2,
    )
    .slice(0, n);

export const formatUSD = (n: number) =>
  n >= 1000
    ? `$${(n / 1000).toFixed(n >= 10000 ? 1 : 2)}k`
    : `$${n.toFixed(0)}`;

export const formatUSDFull = (n: number) =>
  `$${Math.round(n).toLocaleString('en-US')}`;

export const featuredScanResult: Coin = coins[1];
