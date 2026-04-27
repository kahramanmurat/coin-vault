export type Tier = 'quick' | 'standard' | 'expert';

export const tierToModel: Record<Tier, string> = {
  quick: 'claude-haiku-4-5-20251001',
  standard: 'claude-sonnet-4-6',
  expert: 'claude-opus-4-7',
};

export const tierLabel: Record<Tier, string> = {
  quick: 'Quick',
  standard: 'Standard',
  expert: 'Expert',
};

export const tierBlurb: Record<Tier, string> = {
  quick: 'Haiku · fast & cheap',
  standard: 'Sonnet · best balance',
  expert: 'Opus · highest accuracy',
};

export const escalationOrder: Tier[] = ['quick', 'standard', 'expert'];

export const tierThreshold: Record<Tier, number> = {
  quick: 0.85,
  standard: 0.65,
  expert: 0.5,
};
