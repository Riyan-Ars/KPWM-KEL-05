import { AppColors } from '../../../core/theme/colors';

export type AqiCategory =
  | 'good'
  | 'moderate'
  | 'unhealthySensitive'
  | 'unhealthy'
  | 'veryUnhealthy'
  | 'hazardous';

export interface HourlyAqiPoint {
  readonly time: Date;
  readonly usAqi: number;
  readonly pm2_5: number;
}

export interface AirQualityModel {
  readonly usAqi: number;
  readonly europeanAqi?: number;
  readonly pm2_5: number;
  readonly pm10?: number;
  readonly no2?: number;
  readonly o3?: number;
  readonly co?: number;
  readonly so2?: number;
  readonly timestamp: Date;
  readonly standardName: string;
  readonly dataSource: string;
  readonly isModelData: boolean;
  readonly isStale: boolean;
  readonly hourlyForecast: readonly HourlyAqiPoint[];
}

export function getAqiCategory(usAqi: number): AqiCategory {
  if (usAqi <= 50) return 'good';
  if (usAqi <= 100) return 'moderate';
  if (usAqi <= 150) return 'unhealthySensitive';
  if (usAqi <= 200) return 'unhealthy';
  if (usAqi <= 300) return 'veryUnhealthy';
  return 'hazardous';
}

export function getAqiCategoryLabel(usAqi: number, isId = false): string {
  switch (getAqiCategory(usAqi)) {
    case 'good':
      return isId ? 'Baik' : 'Good';
    case 'moderate':
      return isId ? 'Sedang' : 'Moderate';
    case 'unhealthySensitive':
      return isId ? 'Sensitif' : 'Unhealthy for Sensitive Groups';
    case 'unhealthy':
      return isId ? 'Tidak Sehat' : 'Unhealthy';
    case 'veryUnhealthy':
      return isId ? 'Sangat Tidak Sehat' : 'Very Unhealthy';
    case 'hazardous':
      return isId ? 'Berbahaya' : 'Hazardous';
  }
}

export function getAqiCategoryColor(usAqi: number): string {
  switch (getAqiCategory(usAqi)) {
    case 'good':
      return AppColors.statusGood;
    case 'moderate':
      return AppColors.statusModerate;
    case 'unhealthySensitive':
      return AppColors.statusUnhealthySensitive;
    case 'unhealthy':
      return AppColors.statusUnhealthy;
    case 'veryUnhealthy':
      return AppColors.statusVeryUnhealthy;
    case 'hazardous':
      return AppColors.statusHazardous;
  }
}

export function getAqiCategoryIconName(usAqi: number): string {
  switch (getAqiCategory(usAqi)) {
    case 'good':
      return 'checkmark-circle-outline';
    case 'moderate':
      return 'information-circle-outline';
    case 'unhealthySensitive':
      return 'warning-outline';
    case 'unhealthy':
      return 'medkit-outline';
    case 'veryUnhealthy':
      return 'alert-circle-outline';
    case 'hazardous':
      return 'skull-outline';
  }
}

export function getAqiShortHealthAdvice(usAqi: number, isId = false): string {
  switch (getAqiCategory(usAqi)) {
    case 'good':
      return isId
        ? 'Kualitas udara bersih dan memuaskan. Aman untuk aktivitas luar ruangan.'
        : 'Air quality is satisfactory. Normal outdoor activities recommended.';
    case 'moderate':
      return isId
        ? 'Kualitas udara dapat diterima. Kelompok sensitif sebaiknya memantau gejala.'
        : 'Air quality is acceptable. Unusually sensitive individuals should monitor symptoms.';
    case 'unhealthySensitive':
      return isId
        ? 'Penderita gangguan pernapasan, anak-anak, dan lansia sebaiknya kurangi aktivitas luar.'
        : 'People with respiratory conditions, children, and elderly should limit prolonged exertion.';
    case 'unhealthy':
      return isId
        ? 'Semua orang dapat terdampak. Gunakan masker di luar ruangan dan tutup jendela.'
        : 'Everyone may begin to experience health effects. Wear a mask outdoors and close windows.';
    case 'veryUnhealthy':
      return isId
        ? 'Peringatan kesehatan serius. Hindari aktivitas luar dan gunakan penyaring udara.'
        : 'Health alert: serious risk. Avoid outdoor exertion and keep indoor air filtered.';
    case 'hazardous':
      return isId
        ? 'Kondisi darurat polusi udara. Tetap di dalam ruangan dengan ventilasi tertutup.'
        : 'Emergency conditions. Entire population is likely affected. Remain indoors.';
  }
}

export function parseAirQualityJson(json: Record<string, unknown>): AirQualityModel {
  const current = (json.current as Record<string, unknown>) ?? {};
  const hourly = (json.hourly as Record<string, unknown>) ?? {};

  const forecast: HourlyAqiPoint[] = [];

  if (Array.isArray(json.hourlyForecast)) {
    for (const item of json.hourlyForecast) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const t = rec.time ? new Date(String(rec.time)) : null;
        if (t && !Number.isNaN(t.getTime())) {
          forecast.push({
            time: t,
            usAqi: typeof rec.usAqi === 'number' ? Math.round(rec.usAqi) : 45,
            pm2_5: typeof rec.pm2_5 === 'number' ? rec.pm2_5 : 12.0,
          });
        }
      }
    }
  } else {
    const times = Array.isArray(hourly.time) ? hourly.time.map(String) : [];
    const aqis = Array.isArray(hourly.us_aqi) ? hourly.us_aqi : [];
    const pms = Array.isArray(hourly.pm2_5) ? hourly.pm2_5 : [];

    for (let i = 0; i < times.length && i < 24; i += 1) {
      const t = new Date(times[i]);
      if (!Number.isNaN(t.getTime())) {
        const aqiRaw = aqis[i];
        const pmRaw = pms[i];
        forecast.push({
          time: t,
          usAqi: typeof aqiRaw === 'number' ? Math.round(aqiRaw) : 45,
          pm2_5: typeof pmRaw === 'number' ? pmRaw : 12.0,
        });
      }
    }
  }

  const numOrUndef = (v: unknown): number | undefined =>
    typeof v === 'number' && !Number.isNaN(v) ? v : undefined;

  const usAqiVal = Math.round(
    numOrUndef(current.usAqi) ?? numOrUndef(current.us_aqi) ?? 48,
  );
  const europeanAqiRaw = numOrUndef(current.europeanAqi) ?? numOrUndef(current.european_aqi);

  return {
    usAqi: usAqiVal,
    europeanAqi: europeanAqiRaw !== undefined ? Math.round(europeanAqiRaw) : undefined,
    pm2_5: numOrUndef(current.pm2_5) ?? 12.4,
    pm10: numOrUndef(current.pm10),
    no2: numOrUndef(current.nitrogenDioxide) ?? numOrUndef(current.nitrogen_dioxide),
    o3: numOrUndef(current.ozone),
    co: numOrUndef(current.carbonMonoxide) ?? numOrUndef(current.carbon_monoxide),
    so2: numOrUndef(current.sulphurDioxide) ?? numOrUndef(current.sulphur_dioxide),
    timestamp: new Date(),
    standardName:
      typeof json.standardName === 'string'
        ? json.standardName
        : 'US EPA AQI Standard (0-500)',
    dataSource:
      typeof json.dataSource === 'string'
        ? json.dataSource
        : 'Open-Meteo Air Quality (CAMS/ECMWF Model)',
    isModelData: json.isModelData !== false,
    isStale: false,
    hourlyForecast: forecast,
  };
}
