export const AppColors = {
  // Tactical Obsidian Slate Palette (Watch Duty / Windy / Apple Weather inspired)
  bgPrimary: '#090C10',
  surfaceCard: '#11161D',
  surfaceElevated: '#181F29',
  hairlineBorder: 'rgba(255, 255, 255, 0.08)',
  hairlineBorderStrong: 'rgba(255, 255, 255, 0.14)',

  // Text Hierarchy
  primaryText: '#F0F6FC',
  secondaryText: '#8B949E',
  tertiaryText: '#6E7681',
  pureWhite: '#FFFFFF',

  // Semantic Tactical Accents
  emberVermilion: '#F95738', // High Risk / Fire / High Confidence Hotspot
  amber: '#F59E0B',          // Warning / Moderate Risk / AQI Caution
  emerald: '#10B981',        // Safe / Clear / Low Risk
  skyCyan: '#38BDF8',        // Telemetry / Wind / Info

  // Backward-compatible aliases mapped cleanly to Tactical Obsidian Slate
  primaryForest: '#F95738',
  deepForest: '#090C10',
  forestSurface: '#181F29',
  forestHighlight: '#FF785A',
  warmOffWhite: '#090C10',
  alertOrange: '#F95738',
  borderSubtle: 'rgba(255, 255, 255, 0.08)',
  cardBg: '#11161D',
  barBg: '#090C10',
  dividerColor: 'rgba(255, 255, 255, 0.08)',

  // Environmental Status Categories (Air Quality & Thermal Anomalies)
  statusGood: '#10B981',
  statusModerate: '#F59E0B',
  statusUnhealthySensitive: '#FB923C',
  statusUnhealthy: '#F95738',
  statusVeryUnhealthy: '#EF4444',
  statusHazardous: '#DC2626',

  // Satellite Hotspot confidence / thermal intensity
  hotspotHigh: '#F95738',
  hotspotNominal: '#F59E0B',
  hotspotLow: '#38BDF8',
  hotspotRadarBlue: '#38BDF8',
} as const;

export function withAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith('#') || (hex.length !== 7 && hex.length !== 4)) {
    return hex;
  }
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const r = parseInt(full.substring(0, 2), 16);
  const g = parseInt(full.substring(2, 4), 16);
  const b = parseInt(full.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
