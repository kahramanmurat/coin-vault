export const colors = {
  bg: '#0A0A0F',
  bgSoft: '#0F0F17',
  surface: '#14141B',
  surfaceElevated: '#1C1C26',
  border: '#262630',
  borderSoft: '#1F1F2A',
  textPrimary: '#FFFFFF',
  textSecondary: '#A0A0B0',
  textMuted: '#6B6B7B',
  gold: '#D4AF37',
  goldBright: '#F4D03F',
  goldDeep: '#A8851F',
  copper: '#B87333',
  silver: '#C0C0C8',
  bronze: '#8C6A4A',
  success: '#4ADE80',
  danger: '#F87171',
  vaultGlow: 'rgba(212, 175, 55, 0.12)',
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const typography = {
  display: {
    fontSize: 40,
    fontWeight: '700' as const,
    letterSpacing: -1,
  },
  h1: {
    fontSize: 28,
    fontWeight: '700' as const,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 20,
    fontWeight: '600' as const,
    letterSpacing: -0.3,
  },
  body: {
    fontSize: 15,
    fontWeight: '500' as const,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    letterSpacing: 0.4,
  },
  mono: {
    fontFamily:
      'ui-monospace, "SF Mono", "Menlo", "Roboto Mono", "Consolas", monospace',
    fontWeight: '600' as const,
  },
} as const;

export const countryColors: Record<string, string> = {
  USA: '#D4AF37',
  UK: '#A8851F',
  Canada: '#C97B3F',
  France: '#7B6A4F',
  Mexico: '#5C4A3A',
  Greece: '#E8C46A',
};
