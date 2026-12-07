import { AppColors } from '../../../core/theme/colors';

export type HotspotConfidence = 'low' | 'nominal' | 'high';

export interface HotspotModel {
  readonly id: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly brightness: number; // Kelvin
  readonly confidence: HotspotConfidence;
  readonly acquisitionTime: Date;
  readonly satellite: string;
  readonly instrument: string;
  readonly frp: number; // Fire Radiative Power (MW)
  readonly distanceKm?: number;
  readonly isDemo: boolean;
  readonly source: string;
}

export function getHotspotStatusColor(confidence: HotspotConfidence): string {
  switch (confidence) {
    case 'high':
      return AppColors.hotspotHigh;
    case 'nominal':
      return AppColors.hotspotNominal;
    case 'low':
      return AppColors.hotspotLow;
  }
}

export function getHotspotConfidenceLabel(confidence: HotspotConfidence, isId = false): string {
  switch (confidence) {
    case 'high':
      return isId ? 'Keyakinan Tinggi' : 'High Confidence';
    case 'nominal':
      return isId ? 'Keyakinan Sedang' : 'Nominal Confidence';
    case 'low':
      return isId ? 'Keyakinan Rendah' : 'Low Confidence';
  }
}

function parseConfidence(val: unknown): HotspotConfidence {
  const str = val ? String(val).toLowerCase() : '';
  const num = Number.parseInt(str, 10);
  if (str === 'h' || str.includes('high') || (!Number.isNaN(num) && num >= 80)) {
    return 'high';
  }
  if (str === 'l' || str.includes('low') || (!Number.isNaN(num) && num <= 40)) {
    return 'low';
  }
  return 'nominal';
}

export function parseHotspotJson(
  json: Record<string, unknown>,
  isDemoOverride?: boolean,
): HotspotModel {
  const parsedTime = json.acquisitionTime
    ? new Date(String(json.acquisitionTime))
    : new Date();
  const acquisitionTime = Number.isNaN(parsedTime.getTime()) ? new Date() : parsedTime;

  return {
    id: json.id ? String(json.id) : `HS-${Date.now()}`,
    latitude: Number(json.latitude ?? 0),
    longitude: Number(json.longitude ?? 0),
    brightness: typeof json.brightness === 'number' ? json.brightness : 315.0,
    confidence: parseConfidence(json.confidence),
    acquisitionTime,
    satellite: json.satellite ? String(json.satellite) : 'Suomi NPP',
    instrument: json.instrument ? String(json.instrument) : 'VIIRS 375m',
    frp: typeof json.frp === 'number' ? json.frp : 4.2,
    distanceKm: typeof json.distanceKm === 'number' ? json.distanceKm : undefined,
    isDemo: isDemoOverride ?? json.isDemo === true,
    source: json.source ? String(json.source) : 'NASA FIRMS',
  };
}
