export const AppColors = {
  // Haulix / Phenomenon Neutral Charcoal Matte Palette
  bgCanvas: '#0C0D0F',
  bgPrimary: '#111215',
  surfaceCard: '#17191D',
  surfaceElevated: '#1F2228',
  surfaceNested: '#252830',
  hairlineBorder: 'rgba(255, 255, 255, 0.07)',
  hairlineBorderStrong: 'rgba(255, 255, 255, 0.14)',

  // Text Hierarchy (Pure Neutral Silver/Gray)
  primaryText: '#F3F4F6',
  secondaryText: '#9CA3AF',
  tertiaryText: '#8A92A0', // ≥4.5:1 di atas surfaceCard/surfaceElevated
  pureWhite: '#FFFFFF',
  inkDark: '#0C0D0F',

  // Signature Tactical Accents (from reference video)
  signalLime: '#4ADE80',      // Active toggles, speedometer arc, Safe/Normal
  amberGold: '#F59E0B',       // Liquid gauge fill, Caution banner, Moderate/High
  emberVermilion: '#F05252',  // Critical badge, compass needle, High hotspot
  skyCyan: '#38BDF8',         // Info / Wind / Secondary telemetry

  // Semantic aliases (backward-compatible across existing components)
  emerald: '#4ADE80',
  amber: '#F59E0B',
  primaryForest: '#4ADE80',
  deepForest: '#0C0D0F',
  forestSurface: '#1F2228',
  forestHighlight: '#86EFAC',
  warmOffWhite: '#111215',
  alertOrange: '#F59E0B',
  borderSubtle: 'rgba(255, 255, 255, 0.07)',
  cardBg: '#17191D',
  barBg: '#0C0D0F',
  dividerColor: 'rgba(255, 255, 255, 0.07)',

  // Environmental Status Categories
  statusGood: '#4ADE80',
  statusModerate: '#F59E0B',
  statusUnhealthySensitive: '#FB923C',
  statusUnhealthy: '#F05252',
  statusVeryUnhealthy: '#E11D48',
  statusHazardous: '#BE123C',

  // Satellite Hotspot confidence
  hotspotHigh: '#F05252',
  hotspotNominal: '#F59E0B',
  hotspotLow: '#4ADE80',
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
