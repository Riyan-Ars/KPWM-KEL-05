import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { AppColors } from './colors';
import { AppTypography } from './typography';

export type ThemeMode = 'dark' | 'light';
export type ThemeColors = Record<keyof typeof AppColors, string>;

const THEME_STORAGE_KEY = '@fireguard/ui-theme';

// Mode terang memakai aksen yang lebih tenang: tanpa neon di atas latar putih.
const calmAccents: Pick<
  ThemeColors,
  | 'signalLime'
  | 'emerald'
  | 'primaryForest'
  | 'forestHighlight'
  | 'statusGood'
  | 'hotspotLow'
  | 'hotspotRadarBlue'
  | 'skyCyan'
  | 'amberGold'
  | 'amber'
  | 'alertOrange'
  | 'statusModerate'
  | 'hotspotNominal'
  | 'emberVermilion'
  | 'statusUnhealthySensitive'
  | 'statusUnhealthy'
  | 'hotspotHigh'
  | 'statusVeryUnhealthy'
  | 'statusHazardous'
> = {
  signalLime: '#2C7A4B',
  emerald: '#2C7A4B',
  primaryForest: '#2C7A4B',
  forestHighlight: '#2C7A4B',
  statusGood: '#2C7A4B',
  hotspotLow: '#16A34A',
  hotspotRadarBlue: '#0284C7',
  skyCyan: '#0284C7',
  amberGold: '#B45309',
  amber: '#B45309',
  alertOrange: '#B45309',
  statusModerate: '#B45309',
  hotspotNominal: '#F59E0B',
  emberVermilion: '#DC2626',
  statusUnhealthySensitive: '#C2410C',
  statusUnhealthy: '#DC2626',
  hotspotHigh: '#EF4444',
  statusVeryUnhealthy: '#6A4E96',
  statusHazardous: '#8E2F2B',
};

const lightColors: ThemeColors = {
  ...AppColors,
  bgCanvas: '#EDF1EE',
  bgPrimary: '#F5F8F6',
  surfaceCard: '#FFFFFF',
  surfaceElevated: '#EAF0EB',
  surfaceNested: '#DFE7E1',
  hairlineBorder: 'rgba(25, 48, 34, 0.10)',
  hairlineBorderStrong: 'rgba(25, 48, 34, 0.18)',
  primaryText: '#1C2820',
  secondaryText: '#445348',
  tertiaryText: '#58675D',
  inkDark: '#10251A',
  onAccent: '#FFFFFF',
  deepForest: '#EDF1EE',
  forestSurface: '#EAF0EB',
  warmOffWhite: '#F5F8F6',
  cardBg: '#FFFFFF',
  barBg: '#DFE7E1',
  borderSubtle: 'rgba(25, 48, 34, 0.10)',
  dividerColor: 'rgba(25, 48, 34, 0.10)',
  ...calmAccents,
};

const palettes: Record<ThemeMode, ThemeColors> = {
  dark: AppColors,
  light: lightColors,
};

// Token netral diakses lewat AppColors (statis) di beberapa model; pada mode
// terang nilai itu diganti supaya warna aksen tetap tenang dan terbaca.
const darkAccents = Object.fromEntries(
  (Object.keys(calmAccents) as Array<keyof typeof calmAccents>).map((key) => [key, AppColors[key]]),
) as Record<keyof typeof calmAccents, string>;

function applyAccents(mode: ThemeMode) {
  for (const key of Object.keys(calmAccents) as Array<keyof typeof calmAccents>) {
    (AppColors as Record<string, string>)[key] =
      mode === 'light' ? calmAccents[key] : darkAccents[key];
  }
}

const makeTypography = (colors: ThemeColors) =>
  StyleSheet.create({
    ...AppTypography,
    wordmark: { ...AppTypography.wordmark, color: colors.primaryText },
    wordmarkDark: { ...AppTypography.wordmarkDark, color: colors.primaryText },
    pageTitle: { ...AppTypography.pageTitle, color: colors.primaryText },
    microLabel: { ...AppTypography.microLabel, color: colors.secondaryText },
    display: { ...AppTypography.display, color: colors.primaryText },
    metricHero: { ...AppTypography.metricHero, color: colors.primaryText },
    metricMedium: { ...AppTypography.metricMedium, color: colors.primaryText },
    titleLarge: { ...AppTypography.titleLarge, color: colors.primaryText },
    titleMedium: { ...AppTypography.titleMedium, color: colors.primaryText },
    titleSmall: { ...AppTypography.titleSmall, color: colors.primaryText },
    bodyLarge: { ...AppTypography.bodyLarge, color: colors.primaryText },
    bodyMedium: { ...AppTypography.bodyMedium, color: colors.secondaryText },
    bodySmall: { ...AppTypography.bodySmall, color: colors.secondaryText },
    monoCoord: { ...AppTypography.monoCoord, color: colors.secondaryText },
  });

interface AppThemeContextValue {
  mode: ThemeMode;
  colors: ThemeColors;
  typography: ReturnType<typeof makeTypography>;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('dark');

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (mounted && (stored === 'dark' || stored === 'light')) setModeState(stored);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModeState(nextMode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, nextMode).catch(() => undefined);
  }, []);

  const value = useMemo<AppThemeContextValue>(() => {
    const colors = palettes[mode];
    return {
      mode,
      colors,
      typography: makeTypography(colors),
      setMode,
      toggleMode: () => setMode(mode === 'dark' ? 'light' : 'dark'),
    };
  }, [mode, setMode]);

  // Model data (mis. warna prioritas rekomendasi) membaca AppColors secara
  // statis; sinkronkan aksen kalem agar ikut mode terang tanpa store bersama.
  // Dijalankan saat render agar layar dan children memakai nilai yang sama.
  applyAccents(mode);

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function useAppTheme() {
  const context = useContext(AppThemeContext);
  if (!context) throw new Error('useAppTheme must be used within AppThemeProvider');
  return context;
}

export function useThemeStyles<T extends Record<string, object>>(
  createStyles: (colors: ThemeColors) => T,
): T {
  const { colors } = useAppTheme();
  return useMemo(() => StyleSheet.create(createStyles(colors)), [colors, createStyles]);
}
