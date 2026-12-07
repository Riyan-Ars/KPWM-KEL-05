import { ApiClient, apiClient } from '../../../core/network/apiClient';
import { GeoUtils } from '../../../core/utils/geoUtils';
import { HotspotConfidence, HotspotModel, parseHotspotJson } from './hotspotModel';

export class HotspotRepository {
  private readonly client: ApiClient;

  constructor(client: ApiClient = apiClient) {
    this.client = client;
  }

  async fetchHotspots(
    centerLat: number,
    centerLon: number,
    radiusKm = 250.0,
  ): Promise<HotspotModel[]> {
    // 1. Primary: Query centralized FIREGUARD Backend Gateway (Indonesia-wide scope)
    try {
      const responseData = await this.client.get<unknown>('/hotspots', {
        queryParams: {
          latitude: centerLat.toFixed(4),
          longitude: centerLon.toFixed(4),
          radius: Math.round(radiusKm),
          days: 3,
          scope: 'indonesia',
        },
      });

      if (Array.isArray(responseData)) {
        const hotspots = responseData
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((item) => {
            const model = parseHotspotJson(item, item.isDemo === true);
            if (model.distanceKm !== undefined) {
              return model;
            }
            const dist = GeoUtils.calculateDistanceKm(
              centerLat,
              centerLon,
              model.latitude,
              model.longitude,
            );
            return { ...model, distanceKm: dist };
          });

        hotspots.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
        return hotspots;
      }
    } catch {
      // Offline or gateway unreachable; fall through to demo dataset
    }

    // 2. Resilient Demo Fallback clearly labeled with isDemo = true
    return this.getDemoHotspots(centerLat, centerLon, radiusKm);
  }

  getDemoHotspots(centerLat: number, centerLon: number, radiusKm: number): HotspotModel[] {
    const now = Date.now();
    const rawMockData: Array<{
      id: string;
      offsetLat: number;
      offsetLon: number;
      brightness: number;
      confidence: HotspotConfidence;
      frp: number;
      satellite: string;
      instrument: string;
      ageMinutes: number;
    }> = [
      {
        id: 'FIRMS-ID-ACEH-001',
        offsetLat: 0.18,
        offsetLon: 0.14,
        brightness: 334.8,
        confidence: 'high',
        frp: 14.8,
        satellite: 'Suomi-NPP',
        instrument: 'VIIRS 375m',
        ageMinutes: 45,
      },
      {
        id: 'FIRMS-ID-ACEH-002',
        offsetLat: -0.22,
        offsetLon: -0.09,
        brightness: 318.5,
        confidence: 'nominal',
        frp: 6.8,
        satellite: 'NOAA-20',
        instrument: 'VIIRS 375m',
        ageMinutes: 120,
      },
      {
        id: 'FIRMS-ID-ACEH-003',
        offsetLat: 0.35,
        offsetLon: -0.25,
        brightness: 309.2,
        confidence: 'low',
        frp: 3.1,
        satellite: 'Aqua',
        instrument: 'MODIS 1km',
        ageMinutes: 240,
      },
      {
        id: 'FIRMS-ID-ACEH-004',
        offsetLat: -0.48,
        offsetLon: 0.31,
        brightness: 341.2,
        confidence: 'high',
        frp: 19.5,
        satellite: 'Suomi-NPP',
        instrument: 'VIIRS 375m',
        ageMinutes: 320,
      },
    ];

    const hotspots: HotspotModel[] = [];
    for (const data of rawMockData) {
      const lat = centerLat + data.offsetLat;
      const lon = centerLon + data.offsetLon;
      const dist = GeoUtils.calculateDistanceKm(centerLat, centerLon, lat, lon);

      if (dist <= radiusKm * 1.5) {
        hotspots.push({
          id: data.id,
          latitude: lat,
          longitude: lon,
          brightness: data.brightness,
          confidence: data.confidence,
          acquisitionTime: new Date(now - data.ageMinutes * 60_000),
          satellite: data.satellite,
          instrument: data.instrument,
          frp: data.frp,
          distanceKm: dist,
          isDemo: true,
          source: 'NASA FIRMS VIIRS (DEMO)',
        });
      }
    }

    hotspots.sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    return hotspots;
  }
}

export const hotspotRepository = new HotspotRepository();
