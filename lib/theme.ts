// lib/theme.ts
// Fruit-Pack design system — single source of truth for colors, spacing,
// radii, typography and shadows. Styling only; no runtime behavior.

export const colors = {
  // Brand
  primary: '#16A34A',
  primaryDark: '#15803D',
  primarySoft: '#DCFCE7',
  primaryFaint: '#F0FDF4',

  // Surfaces
  background: '#F6F8F4',
  surface: '#FFFFFF',
  surfaceSoft: '#FAFCF8',

  // Text
  ink: '#17251B',
  inkMid: '#42544A',
  inkSoft: '#7C8B81',

  // Lines / borders
  line: '#E5EBE3',
  lineStrong: '#D3DDD2',

  // Semantic
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  success: '#15803D',
  successSoft: '#DCFCE7',

  // Auth hero gradient
  heroStart: '#22C55E',
  heroEnd: '#15803D',

  // Subtle page gradient
  pageStart: '#F8FBF6',
  pageEnd: '#EEF4EA',
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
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

export const shadows = {
  card: {
    shadowColor: '#123018',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  raised: {
    shadowColor: '#123018',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  nav: {
    shadowColor: '#123018',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 10,
  },
} as const;

export const type = {
  title: { fontSize: 26, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.4 },
  heading: { fontSize: 20, fontWeight: '700' as const, color: colors.ink, letterSpacing: -0.2 },
  subheading: { fontSize: 16, fontWeight: '600' as const, color: colors.ink },
  body: { fontSize: 15, color: colors.inkMid },
  caption: { fontSize: 13, color: colors.inkSoft },
} as const;

export const theme = { colors, radius, spacing, shadows, type };
export default theme;
