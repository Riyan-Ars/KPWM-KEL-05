export interface WeatherModel {
  readonly latitude: number;
  readonly longitude: number;
  readonly temperature: number;
  readonly relativeHumidity: number;
  readonly windSpeed: number;
  readonly windDirection: number;
  readonly weatherCode?: number;
  readonly isDay?: boolean;
  readonly retrievedAt: Date;
  readonly source: string;
}

export function parseWeatherJson(json: Record<string, unknown>): WeatherModel {
  const current = (json.current as Record<string, unknown>) ?? json;
  const retrieved = json.retrievedAt ? new Date(String(json.retrievedAt)) : new Date();

  const numOrUndef = (v: unknown): number | undefined =>
    typeof v === 'number' && !Number.isNaN(v) ? v : undefined;

  const temp = numOrUndef(current.temperature) ?? numOrUndef(current.temperature_2m) ?? 25.0;
  const humidity =
    numOrUndef(current.relativeHumidity) ?? numOrUndef(current.relative_humidity_2m) ?? 70;
  const windSpeed =
    numOrUndef(current.windSpeed) ?? numOrUndef(current.wind_speed_10m) ?? 5.0;
  const windDir =
    numOrUndef(current.windDirection) ?? numOrUndef(current.wind_direction_10m) ?? 0;
  const weatherCode =
    numOrUndef(current.weatherCode) ?? numOrUndef(current.weather_code);

  let isDay: boolean | undefined;
  if (typeof current.isDay === 'boolean') {
    isDay = current.isDay;
  } else if (typeof current.is_day === 'number') {
    isDay = current.is_day === 1;
  } else if (typeof current.is_day === 'boolean') {
    isDay = current.is_day;
  }

  return {
    latitude: typeof json.latitude === 'number' ? json.latitude : 0.0,
    longitude: typeof json.longitude === 'number' ? json.longitude : 0.0,
    temperature: temp,
    relativeHumidity: Math.round(humidity),
    windSpeed,
    windDirection: Math.round(windDir),
    weatherCode: weatherCode !== undefined ? Math.round(weatherCode) : undefined,
    isDay,
    retrievedAt: Number.isNaN(retrieved.getTime()) ? new Date() : retrieved,
    source: typeof json.source === 'string' ? json.source : 'Open-Meteo',
  };
}

export function getWeatherDescription(weatherCode: number | undefined, isId: boolean): string {
  if (weatherCode === undefined) {
    return isId ? 'Cuaca tidak tersedia' : 'N/A';
  }
  const c = weatherCode;
  if (isId) {
    if (c === 0) return 'Cerah';
    if (c <= 3) return 'Berawan sebagian';
    if (c <= 19) return 'Berkabut / berasap';
    if (c <= 29) return 'Gerimis';
    if (c <= 39) return 'Berkabut';
    if (c <= 49) return 'Kabut';
    if (c <= 59) return 'Gerimis';
    if (c <= 69) return 'Hujan';
    if (c <= 79) return 'Salju / es';
    if (c <= 84) return 'Hujan lebat';
    if (c <= 99) return 'Badai petir';
    return 'Tidak diketahui';
  }
  if (c === 0) return 'Clear sky';
  if (c <= 3) return 'Partly cloudy';
  if (c <= 19) return 'Haze / smoke';
  if (c <= 39) return 'Fog';
  if (c <= 49) return 'Freezing fog';
  if (c <= 59) return 'Drizzle';
  if (c <= 69) return 'Rain';
  if (c <= 79) return 'Snow';
  if (c <= 84) return 'Rain showers';
  if (c <= 99) return 'Thunderstorm';
  return 'Unknown';
}

export function getWindDirectionLabel(windDirection: number, isId: boolean): string {
  const dirs = isId
    ? ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL']
    : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.floor((windDirection + 22.5) / 45) % 8;
  return dirs[idx];
}
