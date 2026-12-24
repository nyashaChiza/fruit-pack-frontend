// lib/theme.ts
// Fruit-Pack design system — single source of truth for colors, spacing,
// radii, typography and shadows. Styling only; no runtime behavior.

export const colors = {
  // Brand - "Orchard" (see .superdesign/design-system.md)
  primary: '#1E7B4F',
  primaryDark: '#176540',
  primaryDeep: '#0E3B27',
  primarySoft: '#E2F1E8',
  primaryFaint: '#F3FAF6',

  // Accent - citrus (pickups, "collecting", highlights)
  citrus: '#FF8A1F',
  citrusSoft: '#FFEFD9',
  citrusText: '#9A4A00',

  // Berry (drop-off / destination, errors, warnings that need attention)
  berry: '#E0475B',
  berrySoft: '#FDE7EA',

  // Info
  info: '#2F7DD1',
  infoSoft: '#E4EFFB',

  // Surfaces
  background: '#FAF7F0',
  surface: '#FFFFFF',
  surfaceSoft: '#F4F0E6',

  // Text
  ink: '#15221B',
  inkMid: '#4B5A51',
  inkSoft: '#7F8B83',

  // Lines / borders
  line: '#E9E3D3',
  lineStrong: '#D8D0BC',

  // Semantic
  danger: '#E0475B',
  dangerSoft: '#FDE7EA',
  warning: '#9A4A00',
  warningSoft: '#FFEFD9',
  success: '#1E7B4F',
  successSoft: '#E2F1E8',

  // Auth hero gradient
  heroStart: '#2FA36B',
  heroEnd: '#176540',

  // Subtle page gradient
  pageStart: '#FAF7F0',
  pageEnd: '#F4F0E6',
} as const;

export const radius = {
  sm: 10,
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

export const shadows = {
  card: {
    shadowColor: '#3C2D0A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 2,
  },
  raised: {
    shadowColor: '#3C2D0A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  nav: {
    shadowColor: '#3C2D0A',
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
