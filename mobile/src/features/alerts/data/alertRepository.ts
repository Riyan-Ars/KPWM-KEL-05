import { ApiClient, apiClient } from '../../../core/network/apiClient';
import { AlertModel, AlertSeverity, AlertType } from './alertModel';

export class AlertRepository {
  private readonly client: ApiClient;

  constructor(client: ApiClient = apiClient) {
    this.client = client;
  }

  async fetchAlerts(
    latitude: number,
    longitude: number,
    readIds: ReadonlySet<string> = new Set(),
  ): Promise<AlertModel[] | null> {
    try {
      const response = await this.client.get<unknown>('/alerts', {
        queryParams: {
          latitude: latitude.toFixed(4),
          longitude: longitude.toFixed(4),
        },
      });

      if (Array.isArray(response) && response.length > 0) {
        return response
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .map((m) => {
            let type: AlertType = 'systemNotice';
            if (m.type === 'hotspotThermal') type = 'hotspotThermal';
            if (m.type === 'airQualityDegraded') type = 'airQualityDegraded';

            let severity: AlertSeverity = 'info';
            if (m.severity === 'critical') severity = 'critical';
            if (m.severity === 'warning') severity = 'warning';

            const id = m.id ? String(m.id) : `ALT-${Date.now()}`;
            const parsedTime = m.eventTime ? new Date(String(m.eventTime)) : new Date();

            return {
              id,
              type,
              severity,
              title: m.title ? String(m.title) : 'Alert',
              summary: m.summary ? String(m.summary) : '',
              locationName: m.locationName ? String(m.locationName) : 'Regional',
              distanceKm: typeof m.distanceKm === 'number' ? m.distanceKm : undefined,
              eventTime: Number.isNaN(parsedTime.getTime()) ? new Date() : parsedTime,
              source: m.source ? String(m.source) : 'FIREGUARD Gateway',
              isRead: readIds.has(id),
              isLocal: true,
            };
          });
      }
      return null;
    } catch {
      return null;
    }
  }

  getDemoAlerts(): AlertModel[] {
    const now = Date.now();
    return [
      {
        id: 'alt_01',
        type: 'hotspotThermal',
        severity: 'warning',
        title: 'High-Temperature Thermal Anomaly Detected',
        summary:
          'Suomi-NPP VIIRS detected a 334.8 K thermal anomaly ~28 km northeast of monitoring center. FRP: 14.8 MW.',
        locationName: 'Aceh Besar / Indrapuri Sector',
        distanceKm: 28.4,
        eventTime: new Date(now - 42 * 60_000),
        source: 'NASA FIRMS VIIRS (DEMO)',
        isRead: false,
        isLocal: true,
      },
      {
        id: 'alt_02',
        type: 'airQualityDegraded',
        severity: 'info',
        title: 'Morning Particulate Matter Level Stable',
        summary:
          'US EPA AQI index is currently 48 (Good). Atmospheric dispersion forecast remains favorable today.',
        locationName: 'Banda Aceh Basin',
        eventTime: new Date(now - (2 * 60 + 15) * 60_000),
        source: 'Open-Meteo CAMS Model',
        isRead: false,
        isLocal: true,
      },
      {
        id: 'alt_03',
        type: 'systemNotice',
        severity: 'info',
        title: 'Monitoring Baseline Active',
        summary:
          'Thermal anomaly detection radius is configured to 50 km. Data refreshes on app foreground and location change.',
        locationName: 'System',
        eventTime: new Date(now - 5 * 3_600_000),
        source: 'FIREGUARD Core',
        isRead: true,
        isLocal: true,
      },
    ];
  }
}

export const alertRepository = new AlertRepository();
