export const AppConstants = {
  appName: 'FIREGUARD',
  tagline: 'Detect Early. Alert Smart. Protect More.',

  satelliteDisclaimer:
    'Thermal anomalies detected by satellites indicate high ground temperatures. ' +
    'They represent potential hotspots, not verified active fires.',

  airQualityDisclaimer:
    'Air quality metrics are derived from Open-Meteo atmospheric models (CAMS/ECMWF) ' +
    'and verified regional sensors. Modeled data provides geographic awareness and ' +
    'is distinct from direct localized reference-grade station measurements.',

  defaultLatitude: 5.5483, // Banda Aceh
  defaultLongitude: 95.3238,
  defaultLocationName: 'Banda Aceh, Aceh',
  defaultAlertRadiusKm: 50.0,
} as const;
