import { DayPeriod } from '../types/launcher';

export const COLORS = {
  background: '#090C12',
  backgroundDeep: '#06080D',
  backgroundElevated: '#0F1522',
  glass: 'rgba(255, 255, 255, 0.06)',
  glassStrong: 'rgba(255, 255, 255, 0.11)',
  glassSubtle: 'rgba(255, 255, 255, 0.035)',
  glassDark: 'rgba(10, 14, 22, 0.86)',
  bannerGlass: 'rgba(10, 14, 22, 0.58)',
  border: 'rgba(255, 255, 255, 0.10)',
  borderSubtle: 'rgba(255, 255, 255, 0.06)',
  borderFocus: '#F8FAFC',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  accentBlue: '#38BDF8',
  accentGold: '#FBBF24',
  accentEmerald: '#34D399',
  danger: '#FB7185',
} as const;

export const DAY_PERIOD_GRADIENTS: Record<DayPeriod, readonly [string, string, string]> = {
  morning: ['#111B2E', '#0B101B', '#070A10'],
  afternoon: ['#0D1626', '#0A0F1A', '#06090F'],
  evening: ['#171327', '#0D101B', '#070A10'],
  night: ['#0A0F1C', '#080B12', '#05070B'],
};

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 44,
  screenX: 36,
  screenY: 14,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  banner: 26,
  pill: 999,
} as const;

export const CARD_SIZES = {
  favoriteWidth: 134,
  favoriteHeight: 76,
  installedWidth: 124,
  installedHeight: 70,
} as const;

export const TYPOGRAPHY = {
  clockSize: 56,
  clockPeriodSize: 18,
  dateSize: 15,
  sectionTitle: 18,
  cardTitleFavorite: 15,
  cardTitleInstalled: 13,
  body: 14,
  caption: 12,
} as const;
