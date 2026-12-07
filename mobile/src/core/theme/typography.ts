import { Platform, StyleSheet } from 'react-native';
import { AppColors } from './colors';

export const FontFamily = {
  sans: Platform.select({
    ios: 'System',
    android: 'Roboto',
    default: 'System',
  }),
  mono: Platform.select({
    ios: 'Courier',
    android: 'monospace',
    default: 'monospace',
  }),
} as const;

export const AppTypography = StyleSheet.create({
  wordmark: {
    fontFamily: FontFamily.sans,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2.8,
    color: AppColors.pureWhite,
  },
  wordmarkDark: {
    fontFamily: FontFamily.sans,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2.8,
    color: AppColors.deepForest,
  },
  display: {
    fontFamily: FontFamily.sans,
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: AppColors.primaryText,
    lineHeight: 37,
  },
  titleLarge: {
    fontFamily: FontFamily.sans,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    color: AppColors.primaryText,
    lineHeight: 28,
  },
  titleMedium: {
    fontFamily: FontFamily.sans,
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.2,
    color: AppColors.primaryText,
    lineHeight: 22,
  },
  titleSmall: {
    fontFamily: FontFamily.sans,
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0,
    color: AppColors.primaryText,
  },
  bodyLarge: {
    fontFamily: FontFamily.sans,
    fontSize: 15,
    fontWeight: '400',
    color: AppColors.primaryText,
    lineHeight: 22,
  },
  bodyMedium: {
    fontFamily: FontFamily.sans,
    fontSize: 13,
    fontWeight: '400',
    color: AppColors.secondaryText,
    lineHeight: 18,
  },
  bodySmall: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    fontWeight: '400',
    color: AppColors.secondaryText,
    lineHeight: 15,
  },
  monoCoord: {
    fontFamily: FontFamily.mono,
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.5,
    color: AppColors.primaryForest,
  },
  badgeLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
});
