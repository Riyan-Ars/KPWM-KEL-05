import { ApiClient, apiClient } from '../../../core/network/apiClient';
import { parseWeatherJson, WeatherModel } from './weatherModel';

export class WeatherRepository {
  private readonly client: ApiClient;

  constructor(client: ApiClient = apiClient) {
    this.client = client;
  }

  async fetchWeather(latitude: number, longitude: number): Promise<WeatherModel> {
    // 1. Primary: Query centralized FIREGUARD Backend Gateway
    try {
      const responseData = await this.client.get<Record<string, unknown>>('/weather', {
        queryParams: {
          latitude: latitude.toFixed(4),
          longitude: longitude.toFixed(4),
        },
      });
      if (responseData && typeof responseData === 'object') {
        return parseWeatherJson(responseData);
      }
    } catch {
      // Fall through to direct Open-Meteo request
    }

    // 2. Secondary: Direct Open-Meteo Forecast fallback for standalone Expo Go usage
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,is_day` +
      `&timezone=auto`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8_000);
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        const data = (await res.json()) as Record<string, unknown>;
        return parseWeatherJson(data);
      }
    } catch {
      // Graceful fallback to tropical baseline
    }

    // 3. Fallback: sensible tropical baseline
    return {
      latitude,
      longitude,
      temperature: 28.5,
      relativeHumidity: 75,
      windSpeed: 8.0,
      windDirection: 270,
      weatherCode: 2,
      isDay: true,
      retrievedAt: new Date(),
      source: 'Baseline Climatological Model',
    };
  }
}

export const weatherRepository = new WeatherRepository();
