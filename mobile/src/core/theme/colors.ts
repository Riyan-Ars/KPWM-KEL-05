export const AppColors = {
  // Dark "Ember" theme (token names kept for compatibility)
  primaryForest: '#FF7A3D',   // accent (ember orange)
  deepForest: '#0A0E13',      // darkest background / nav
  forestSurface: '#222B36',   // chips, subtle surfaces
  forestHighlight: '#FF9A5C',
  warmOffWhite: '#0F141A',    // screen background
  pureWhite: '#FFFFFF',
  alertOrange: '#FF6B2C',
  secondaryText: '#8F9BAA',
  primaryText: '#EEF2F6',
  borderSubtle: '#273140',
  cardBg: '#171E27',
  barBg: '#121820',
  dividerColor: '#242D39',

  // Environmental Status Categories (Air Quality & Thermal Anomalies)
  statusGood: '#34D399',
  statusModerate: '#FBBF24',
  statusUnhealthySensitive: '#FB923C',
  statusUnhealthy: '#F87171',
  statusVeryUnhealthy: '#A78BFA',
  statusHazardous: '#E11D48',

  // Satellite Hotspot confidence / thermal intensity
  hotspotHigh: '#F43F5E',
  hotspotNominal: '#FF7A3D',
  hotspotLow: '#FBBF24',
  hotspotRadarBlue: '#38BDF8',
} as const;

export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
