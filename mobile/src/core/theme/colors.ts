export const AppColors = {
  // Restrained green-black surfaces inspired by the signal-green reference.
  bgCanvas: '#070908',
  bgPrimary: '#0A0C0B',
  surfaceCard: '#0E110F',
  surfaceElevated: '#141816',
  surfaceNested: '#191E1B',
  hairlineBorder: 'rgba(255, 255, 255, 0.07)',
  hairlineBorderStrong: 'rgba(255, 255, 255, 0.13)',

  // Text Hierarchy (Pure Neutral Silver/Gray)
  primaryText: '#F4F6F5',
  secondaryText: '#A0A8A3',
  tertiaryText: '#78817B',
  pureWhite: '#FFFFFF',
  inkDark: '#070908',
  onAccent: '#070908',

  // Signature Tactical Accents (from reference video)
  signalLime: '#5CEBA4',
  amberGold: '#D9B45B',
  emberVermilion: '#E47868',
  skyCyan: '#5CEBA4',

  // Semantic aliases (backward-compatible across existing components)
  emerald: '#5CEBA4',
  amber: '#D9B45B',
  primaryForest: '#5CEBA4',
  deepForest: '#070908',
  forestSurface: '#141816',
  forestHighlight: '#9AF2C2',
  warmOffWhite: '#0A0C0B',
  alertOrange: '#D9B45B',
  borderSubtle: 'rgba(255, 255, 255, 0.07)',
  cardBg: '#0E110F',
  barBg: '#070908',
  dividerColor: 'rgba(255, 255, 255, 0.07)',

  // Environmental Status Categories
  statusGood: '#5CEBA4',
  statusModerate: '#D9B45B',
  statusUnhealthySensitive: '#DA9450',
  statusUnhealthy: '#E47868',
  statusVeryUnhealthy: '#A98BD4',
  statusHazardous: '#D95D55',

  // Satellite Hotspot confidence
  hotspotHigh: '#E47868',
  hotspotNominal: '#D9B45B',
  hotspotLow: '#5CEBA4',
  hotspotRadarBlue: '#5CEBA4',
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
