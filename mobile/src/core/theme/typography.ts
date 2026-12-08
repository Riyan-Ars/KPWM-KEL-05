import { Platform, StyleSheet } from 'react-native';
import { AppColors } from './colors';

export const FontFamily = {
  sans: Platform.select({
    ios: 'System',
    android: 'Roboto',
    default: 'System',
  }),
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
} as const;

export const AppTypography = StyleSheet.create({
  wordmark: {
    fontFamily: FontFamily.sans,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1.8,
    color: AppColors.primaryText,
  },
  wordmarkDark: {
    fontFamily: FontFamily.sans,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1.8,
    color: AppColors.primaryText,
  },
  pageTitle: {
    fontFamily: FontFamily.sans,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: AppColors.primaryText,
  },
  microLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: AppColors.secondaryText,
  },
  display: {
    fontFamily: FontFamily.sans,
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  metricHero: {
    fontFamily: FontFamily.sans,
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -1,
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  metricMedium: {
    fontFamily: FontFamily.sans,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  titleLarge: {
    fontFamily: FontFamily.sans,
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: AppColors.primaryText,
    lineHeight: 25,
  },
  titleMedium: {
    fontFamily: FontFamily.sans,
    fontSize: 15.5,
    fontWeight: '600',
    letterSpacing: -0.2,
    color: AppColors.primaryText,
    lineHeight: 21,
  },
  titleSmall: {
    fontFamily: FontFamily.sans,
    fontSize: 13.5,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  bodyLarge: {
    fontFamily: FontFamily.sans,
    fontSize: 14,
    fontWeight: '400',
    color: AppColors.primaryText,
    lineHeight: 20,
  },
  bodyMedium: {
    fontFamily: FontFamily.sans,
    fontSize: 12.5,
    fontWeight: '400',
    color: AppColors.secondaryText,
    lineHeight: 18,
  },
  bodySmall: {
    fontFamily: FontFamily.sans,
    fontSize: 11.5,
    fontWeight: '400',
    color: AppColors.secondaryText,
    lineHeight: 16,
  },
  monoCoord: {
    fontFamily: FontFamily.mono,
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.2,
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  badgeLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
});
