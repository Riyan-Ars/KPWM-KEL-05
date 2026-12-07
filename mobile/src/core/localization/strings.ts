export type AppLanguageCode = 'id' | 'en';

export interface AppStrings {
  readonly locale: AppLanguageCode;
  readonly isId: boolean;

  // Navigation
  readonly navOverview: string;
  readonly navMap: string;
  readonly navAirQuality: string;
  readonly navAlerts: string;
  readonly navProfile: string;

  // Home / Overview
  readonly satelliteSync: string;
  readonly observedLabel: string;
  readonly updatedLabel: string;
  readonly airQualityIndexTitle: string;
  readonly modelEcwmF: string;
  readonly thermalAnomaliesTitle: string;
  readonly demoDataLabel: string;
  readonly detectedLabel: string;
  readonly nearestHotspot: (kmText: string) => string;
  readonly noHotspotsNearby: string;
  readonly monitoredViaViirs: string;
  readonly safetyRecommendationTitle: string;
  readonly regionalRadarTitle: string;
  readonly radiusLabel: string;
  readonly exploreFullMap: string;
  readonly satelliteDisclaimer: string;
  readonly airQualityDisclaimer: string;

  // Map Controls & Headers
  readonly mapTitle: string;
  readonly mapGlobalReset: string;
  readonly mapIndonesiaBtn: string;
  readonly mapMyLocation: string;
  readonly mapRefresh: string;
  readonly mapLayers: string;
  readonly mapLayerHotspots: string;
  readonly mapLayerAirQuality: string;
  readonly mapLayerCombined: string;
  readonly mapLayerBaseOnly: string;
  readonly mapFilterAll: string;
  readonly mapFilterHighConf: string;
  readonly mapFilterWithin25km: string;
  readonly mapFilterWithin50km: string;
  readonly mapLegendAnomaly: string;
  readonly mapLegendAqi: string;
  readonly mapLegendHighConf: string;
  readonly mapLegendNominalConf: string;
  readonly mapLegendLowConf: string;
  readonly mapLegendGood: string;
  readonly mapLegendModerate: string;
  readonly mapLegendSensitive: string;
  readonly mapLegendUnhealthy: string;
  readonly mapLegendVeryUnhealthy: string;
  readonly mapLegendHazardous: string;
  readonly mapIndexStandard: string;
  readonly mapFineParticulate: string;
  readonly mapCategory: string;

  // Telemetry details
  readonly coordinates: string;
  readonly confidence: string;
  readonly distance: string;
  readonly brightness: string;
  readonly radiativePower: string;
  readonly observationTime: string;
  readonly satellite: string;
  readonly instrument: string;
  readonly dataSource: string;

  // Air Quality
  readonly aqiScreenTitle: string;
  readonly aqiCurrentTitle: string;
  readonly aqiCurrentIndexUpper: string;
  readonly aqiIndexScale: string;
  readonly aqiHourlyForecastUpper: string;
  readonly aqiNext16Hours: string;
  readonly aqiPollutantsUpper: string;
  readonly aqiSafetyActionsUpper: string;
  readonly aqiTransparencyUpper: string;
  readonly hourlyForecastTitle: string;
  readonly healthAdviceTitle: string;
  readonly pollutantBreakdown: string;

  // Alerts
  readonly alertsTitle: string;
  readonly markAllRead: string;
  readonly noAlerts: string;
  readonly alertsDisclosure: string;
  readonly alertsSourceLabel: string;

  // Settings & Profile
  readonly settingsTitle: string;
  readonly languageSelect: string;
  readonly monitoringZone: string;
  readonly gpsLocation: string;
  readonly dataAttribution: string;
  readonly disclaimerTitle: string;
  readonly locationModalTitle: string;
  readonly locationModalSubtitle: string;
  readonly locationSearchPlaceholder: string;
}

export function getAppStrings(locale: AppLanguageCode): AppStrings {
  const isId = locale === 'id';
  return {
    locale,
    isId,

    // Navigation
    navOverview: isId ? 'Beranda' : 'Home',
    navMap: isId ? 'Peta' : 'Map',
    navAirQuality: isId ? 'Kualitas Udara' : 'Air Quality',
    navAlerts: isId ? 'Peringatan' : 'Alerts',
    navProfile: isId ? 'Profil' : 'Profile',

    // Home / Overview
    satelliteSync: isId ? 'SINKRON SATELIT' : 'SATELLITE SYNC',
    observedLabel: isId ? 'Pantauan' : 'Observed',
    updatedLabel: isId ? 'Diperbarui' : 'Updated',
    airQualityIndexTitle: isId ? 'INDEKS KUALITAS UDARA' : 'AIR QUALITY INDEX',
    modelEcwmF: isId ? 'Model: ECMWF CAMS' : 'Model: ECMWF CAMS',
    thermalAnomaliesTitle: isId ? 'ANOMALI TERMAL (TITIK PANAS)' : 'THERMAL ANOMALIES (HOTSPOTS)',
    demoDataLabel: isId ? 'DATA DEMO' : 'DEMO DATA',
    detectedLabel: isId ? 'Terdeteksi' : 'Detected',
    nearestHotspot: (kmText: string) =>
      isId ? `Terdekat: ${kmText} km` : `Nearest: ${kmText} km away`,
    noHotspotsNearby: isId
      ? 'Tidak ada anomali termal terdeteksi'
      : 'No thermal anomalies detected nearby',
    monitoredViaViirs: isId
      ? 'Dipantau melalui sensor satelit NASA VIIRS & MODIS'
      : 'Monitored via NASA VIIRS & MODIS satellite sensors',
    safetyRecommendationTitle: isId ? 'REKOMENDASI KESELAMATAN' : 'SAFETY RECOMMENDATION',
    regionalRadarTitle: isId ? 'RADAR SATELIT REGIONAL' : 'REGIONAL SATELLITE RADAR',
    radiusLabel: isId ? 'Radius' : 'Radius',
    exploreFullMap: isId ? 'Buka Peta Lengkap' : 'Explore Full Map',
    satelliteDisclaimer: isId
      ? 'Anomali termal satelit menunjukkan suhu permukaan tinggi dan merupakan indikasi titik panas, bukan kepastian kebakaran aktif di lapangan.'
      : 'Thermal anomalies detected by satellites indicate high ground temperatures. They represent potential hotspots, not verified active fires.',
    airQualityDisclaimer: isId
      ? 'Data kualitas udara berasal dari model atmosfer Open-Meteo (CAMS/ECMWF) untuk pemantauan regional dan berbeda dari pengukuran stasiun lokal langsung.'
      : 'Air quality metrics are derived from Open-Meteo atmospheric models (CAMS/ECMWF) for geographic awareness and differ from local reference-grade stations.',

    // Map Controls & Headers
    mapTitle: isId ? 'RADAR SATELIT & CUACA' : 'SATELLITE & WEATHER RADAR',
    mapGlobalReset: isId ? 'Tampilan Indonesia' : 'Indonesia View',
    mapIndonesiaBtn: isId ? 'Se-Indonesia' : 'All Indonesia',
    mapMyLocation: isId ? 'Lokasi Saya' : 'My Location',
    mapRefresh: isId ? 'Segarkan' : 'Refresh',
    mapLayers: isId ? 'Lapisan Peta' : 'Map Layers',
    mapLayerHotspots: isId ? 'Titik Panas Satelit' : 'Hotspots',
    mapLayerAirQuality: isId ? 'Kualitas Udara' : 'Air Quality',
    mapLayerCombined: isId ? 'Titik Panas + Udara' : 'Hotspots + Air Quality',
    mapLayerBaseOnly: isId ? 'Peta Dasar Saja' : 'Base Map Only',
    mapFilterAll: isId ? 'Semua' : 'All',
    mapFilterHighConf: isId ? 'Tingkat Tinggi' : 'High Confidence',
    mapFilterWithin25km: isId ? 'Radius 25 km' : 'Within 25 km',
    mapFilterWithin50km: isId ? 'Radius 50 km' : 'Within 50 km',
    mapLegendAnomaly: isId ? 'KEPERCAYAAN TITIK PANAS' : 'ANOMALY CONFIDENCE',
    mapLegendAqi: isId ? 'INDEKS KUALITAS UDARA (AQI)' : 'AIR QUALITY INDEX (AQI)',
    mapLegendHighConf: isId ? 'Tinggi (>80%)' : 'High (>80%)',
    mapLegendNominalConf: isId ? 'Sedang (40-80%)' : 'Nominal (40-80%)',
    mapLegendLowConf: isId ? 'Rendah (<40%)' : 'Low (<40%)',
    mapLegendGood: isId ? 'Baik (0-50)' : 'Good (0-50)',
    mapLegendModerate: isId ? 'Sedang (51-100)' : 'Moderate (51-100)',
    mapLegendSensitive: isId ? 'Sensitif (101-150)' : 'Sensitive (101-150)',
    mapLegendUnhealthy: isId ? 'Tidak Sehat (151-200)' : 'Unhealthy (151-200)',
    mapLegendVeryUnhealthy: isId ? 'Sangat Tidak Sehat (201-300)' : 'Very Unhealthy (201-300)',
    mapLegendHazardous: isId ? 'Berbahaya (>300)' : 'Hazardous (>300)',
    mapIndexStandard: isId ? 'Standar Indeks' : 'Index Standard',
    mapFineParticulate: isId ? 'Partikulat Halus' : 'Fine Particulate',
    mapCategory: isId ? 'Kategori' : 'Category',

    // Telemetry details
    coordinates: isId ? 'Koordinat' : 'Coordinates',
    confidence: isId ? 'Kepercayaan' : 'Confidence',
    distance: isId ? 'Jarak' : 'Distance',
    brightness: isId ? 'Suhu Termal' : 'Thermal Brightness',
    radiativePower: isId ? 'Daya Radiasi (FRP)' : 'Radiative Power (FRP)',
    observationTime: isId ? 'Waktu Pantau' : 'Observation Time',
    satellite: isId ? 'Satelit' : 'Satellite',
    instrument: isId ? 'Instrumen' : 'Instrument',
    dataSource: isId ? 'Sumber Data' : 'Data Source',

    // Air Quality
    aqiScreenTitle: isId ? 'ATMOSFER & KUALITAS UDARA' : 'ATMOSPHERIC & AIR QUALITY',
    aqiCurrentTitle: isId ? 'Kualitas Udara Saat Ini' : 'Current Air Quality Index',
    aqiCurrentIndexUpper: isId ? 'INDEKS UDARA SAAT INI' : 'CURRENT AIR INDEX',
    aqiIndexScale: isId ? 'Skala Indeks (0-500)' : 'Index Scale (0-500)',
    aqiHourlyForecastUpper: isId ? 'PRAKIRAAN TREN AQI PER JAM' : 'HOURLY AQI DISPERSION FORECAST',
    aqiNext16Hours: isId ? '16 Jam Mendatang' : 'Next 16 Hours',
    aqiPollutantsUpper: isId ? 'RINCIAN POLUTAN TERUKUR & MODEL' : 'MEASURED & MODELED POLLUTANTS',
    aqiSafetyActionsUpper: isId ? 'TINDAKAN KESELAMATAN' : 'TRANSPARENT SAFETY ACTIONS',
    aqiTransparencyUpper: isId ? 'SUMBER MODEL & TRANSPARANSI' : 'MODEL SOURCE & TRANSPARENCY',
    hourlyForecastTitle: isId ? 'Prakiraan 24 Jam Mendatang' : '24-Hour Forecast Trend',
    healthAdviceTitle: isId ? 'Panduan Tindakan' : 'Actionable Health Guidance',
    pollutantBreakdown: isId ? 'Rincian Polutan Udara' : 'Pollutant Breakdown',

    // Alerts
    alertsTitle: isId ? 'Peringatan & Sentinel' : 'Alerts & Sentinel',
    markAllRead: isId ? 'Tandai Semua Dibaca' : 'Mark all as read',
    noAlerts: isId
      ? 'Belum ada peringatan aktif di area pemantauan Anda.'
      : 'No active alerts in your monitoring zone.',
    alertsDisclosure: isId
      ? 'Peringatan lokal aktif. Sinkronisasi otomatis berjalan saat aplikasi dibuka atau lokasi berubah.'
      : 'Local device alerts active. Automatic sync runs on app open and location changes.',
    alertsSourceLabel: isId ? 'Sumber' : 'Source',

    // Settings & Profile
    settingsTitle: isId ? 'Pengaturan & Preferensi' : 'Settings & Preferences',
    languageSelect: isId ? 'Bahasa Aplikasi' : 'Application Language',
    monitoringZone: isId ? 'Zona Pemantauan Aktif' : 'Active Monitoring Zone',
    gpsLocation: isId ? 'Gunakan GPS Perangkat' : 'Use Device GPS',
    dataAttribution: isId ? 'Atribusi & Sumber Resmi' : 'Attribution & Official Sources',
    disclaimerTitle: isId ? 'Pernyataan Ilmiah' : 'Scientific Disclaimer',
    locationModalTitle: isId ? 'Pilih Kota Pantauan Indonesia' : 'Select Monitoring City',
    locationModalSubtitle: isId
      ? 'Pilih wilayah pemantauan di seluruh Indonesia:'
      : 'Choose a monitored city across Indonesia:',
    locationSearchPlaceholder: isId ? 'Cari kota atau provinsi...' : 'Search city or province...',
  };
}
