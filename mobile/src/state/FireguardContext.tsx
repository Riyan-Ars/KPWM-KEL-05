import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppLanguageCode, AppStrings, getAppStrings } from '../core/localization/strings';
import { AirQualityModel } from '../features/air_quality/data/airQualityModel';
import { airQualityRepository } from '../features/air_quality/data/airQualityRepository';
import { AlertModel } from '../features/alerts/data/alertModel';
import { alertRepository } from '../features/alerts/data/alertRepository';
import { HotspotModel } from '../features/hotspots/data/hotspotModel';
import { hotspotRepository } from '../features/hotspots/data/hotspotRepository';
import {
  DEFAULT_LOCATION_PRESETS,
  findPresetById,
  LocationPreset,
} from '../features/profile/data/locationPreset';
import { RecommendationEngine } from '../features/recommendations/domain/recommendationEngine';
import { RecommendationModel } from '../features/recommendations/domain/recommendationModel';
import { WeatherModel } from '../features/weather/data/weatherModel';
import { weatherRepository } from '../features/weather/data/weatherRepository';

const PREF_LOCALE = 'selected_locale_code';
const PREF_LOCATION_ID = 'selected_location_id';
const PREF_ALERT_RADIUS = 'alert_radius_km';

export type NavTabIndex = 0 | 1 | 2 | 3 | 4;

interface FireguardContextValue {
  // Navigation
  currentTab: NavTabIndex;
  setCurrentTab: (index: NavTabIndex) => void;
  focusedHotspot: HotspotModel | null;
  focusHotspotOnMap: (hotspot: HotspotModel) => void;
  clearFocusedHotspot: () => void;

  // Localization
  locale: AppLanguageCode;
  setLocale: (code: AppLanguageCode) => Promise<void>;
  strings: AppStrings;

  // Location & Radius
  selectedLocation: LocationPreset;
  selectLocation: (preset: LocationPreset) => void;
  selectGpsLocation: (lat: number, lon: number, label?: string) => void;
  alertRadiusKm: number;
  setAlertRadiusKm: (km: number) => void;

  // Notification toggles
  notifyHotspots: boolean;
  setNotifyHotspots: (val: boolean) => void;
  notifyAqi: boolean;
  setNotifyAqi: (val: boolean) => void;

  // Live data states
  airQuality: AirQualityModel | null;
  airQualityLoading: boolean;
  airQualityError: string | null;

  hotspots: HotspotModel[];
  hotspotsLoading: boolean;
  hotspotsError: string | null;

  weather: WeatherModel | null;
  weatherLoading: boolean;

  alerts: AlertModel[];
  unreadAlertsCount: number;
  markAlertAsRead: (id: string) => void;
  markAllAlertsAsRead: () => void;

  // Recommendations
  recommendations: RecommendationModel[];
  primaryRecommendation: RecommendationModel;

  // Refresh triggers
  refreshAll: () => Promise<void>;
  refreshAirQuality: () => Promise<void>;
  refreshHotspots: () => Promise<void>;
  lastUpdatedAt: Date;
}

const FireguardContext = createContext<FireguardContextValue | undefined>(undefined);

export const FireguardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTab, setCurrentTab] = useState<NavTabIndex>(0);
  const [focusedHotspot, setFocusedHotspot] = useState<HotspotModel | null>(null);
  const [locale, setLocaleState] = useState<AppLanguageCode>('id');
  const [selectedLocation, setSelectedLocation] = useState<LocationPreset>(
    DEFAULT_LOCATION_PRESETS[0],
  );
  const [alertRadiusKm, setAlertRadiusState] = useState<number>(50);
  const [notifyHotspots, setNotifyHotspots] = useState<boolean>(true);
  const [notifyAqi, setNotifyAqi] = useState<boolean>(true);

  const [airQuality, setAirQuality] = useState<AirQualityModel | null>(null);
  const [airQualityLoading, setAirQualityLoading] = useState<boolean>(true);
  const [airQualityError, setAirQualityError] = useState<string | null>(null);

  const [hotspots, setHotspots] = useState<HotspotModel[]>([]);
  const [hotspotsLoading, setHotspotsLoading] = useState<boolean>(true);
  const [hotspotsError, setHotspotsError] = useState<string | null>(null);

  const [weather, setWeather] = useState<WeatherModel | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);

  const [alerts, setAlerts] = useState<AlertModel[]>(() => alertRepository.getDemoAlerts());
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date>(() => new Date());

  // Hydrate persisted preferences on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [savedLocale, savedLocId, savedRadius] = await Promise.all([
          AsyncStorage.getItem(PREF_LOCALE),
          AsyncStorage.getItem(PREF_LOCATION_ID),
          AsyncStorage.getItem(PREF_ALERT_RADIUS),
        ]);
        if (!active) return;

        if (savedLocale === 'id' || savedLocale === 'en') {
          setLocaleState(savedLocale);
        }
        if (savedLocId) {
          const preset = findPresetById(savedLocId);
          if (preset) setSelectedLocation(preset);
        }
        if (savedRadius) {
          const parsed = Number(savedRadius);
          if (!Number.isNaN(parsed) && parsed >= 15 && parsed <= 200) {
            setAlertRadiusState(parsed);
          }
        }
      } catch {
        // Ignore AsyncStorage read failure
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const setLocale = useCallback(async (code: AppLanguageCode) => {
    setLocaleState(code);
    try {
      await AsyncStorage.setItem(PREF_LOCALE, code);
    } catch {
      // Ignore persistence error
    }
  }, []);

  const selectLocation = useCallback((preset: LocationPreset) => {
    setSelectedLocation(preset);
    AsyncStorage.setItem(PREF_LOCATION_ID, preset.id).catch(() => {});
  }, []);

  const selectGpsLocation = useCallback((lat: number, lon: number, label?: string) => {
    const gpsPreset: LocationPreset = {
      id: 'gps_current',
      name: label ?? 'GPS',
      region: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
      latitude: lat,
      longitude: lon,
      isGps: true,
    };
    setSelectedLocation(gpsPreset);
    AsyncStorage.setItem(PREF_LOCATION_ID, 'gps_current').catch(() => {});
  }, []);

  const setAlertRadiusKm = useCallback((km: number) => {
    setAlertRadiusState(km);
    AsyncStorage.setItem(PREF_ALERT_RADIUS, String(km)).catch(() => {});
  }, []);

  const refreshAirQuality = useCallback(async () => {
    setAirQualityLoading(true);
    setAirQualityError(null);
    try {
      const data = await airQualityRepository.fetchAirQuality(
        selectedLocation.latitude,
        selectedLocation.longitude,
      );
      setAirQuality(data);
    } catch (err) {
      setAirQualityError(err instanceof Error ? err.message : String(err));
    } finally {
      setAirQualityLoading(false);
    }
  }, [selectedLocation.latitude, selectedLocation.longitude]);

  const refreshHotspots = useCallback(async () => {
    setHotspotsLoading(true);
    setHotspotsError(null);
    try {
      const data = await hotspotRepository.fetchHotspots(
        selectedLocation.latitude,
        selectedLocation.longitude,
      );
      setHotspots(data);
    } catch (err) {
      setHotspotsError(err instanceof Error ? err.message : String(err));
    } finally {
      setHotspotsLoading(false);
    }
  }, [selectedLocation.latitude, selectedLocation.longitude]);

  const refreshWeather = useCallback(async () => {
    setWeatherLoading(true);
    try {
      const data = await weatherRepository.fetchWeather(
        selectedLocation.latitude,
        selectedLocation.longitude,
      );
      setWeather(data);
    } finally {
      setWeatherLoading(false);
    }
  }, [selectedLocation.latitude, selectedLocation.longitude]);

  const refreshAlerts = useCallback(async () => {
    const readIds = new Set(alerts.filter((a) => a.isRead).map((a) => a.id));
    const live = await alertRepository.fetchAlerts(
      selectedLocation.latitude,
      selectedLocation.longitude,
      readIds,
    );
    if (live && live.length > 0) {
      setAlerts(live);
    }
  }, [selectedLocation.latitude, selectedLocation.longitude]);

  const refreshAll = useCallback(async () => {
    await Promise.all([
      refreshAirQuality(),
      refreshHotspots(),
      refreshWeather(),
      refreshAlerts(),
    ]);
    setLastUpdatedAt(new Date());
  }, [refreshAirQuality, refreshHotspots, refreshWeather, refreshAlerts]);

  // Refetch whenever selected location changes
  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const markAlertAsRead = useCallback((id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, isRead: true } : a)));
  }, []);

  const markAllAlertsAsRead = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
  }, []);

  const unreadAlertsCount = useMemo(
    () => alerts.filter((a) => !a.isRead).length,
    [alerts],
  );

  const strings = useMemo(() => getAppStrings(locale), [locale]);

  const recommendations = useMemo(() => {
    const effectiveAqi: AirQualityModel =
      airQuality ?? airQualityRepository.getFallbackData();
    return RecommendationEngine.evaluate(effectiveAqi, hotspots, locale === 'id');
  }, [airQuality, hotspots, locale]);

  const primaryRecommendation = recommendations[0];

  const focusHotspotOnMap = useCallback((hotspot: HotspotModel) => {
    setFocusedHotspot(hotspot);
    setCurrentTab(1);
  }, []);

  const clearFocusedHotspot = useCallback(() => {
    setFocusedHotspot(null);
  }, []);

  const value: FireguardContextValue = {
    currentTab,
    setCurrentTab,
    focusedHotspot,
    focusHotspotOnMap,
    clearFocusedHotspot,
    locale,
    setLocale,
    strings,
    selectedLocation,
    selectLocation,
    selectGpsLocation,
    alertRadiusKm,
    setAlertRadiusKm,
    notifyHotspots,
    setNotifyHotspots,
    notifyAqi,
    setNotifyAqi,
    airQuality,
    airQualityLoading,
    airQualityError,
    hotspots,
    hotspotsLoading,
    hotspotsError,
    weather,
    weatherLoading,
    alerts,
    unreadAlertsCount,
    markAlertAsRead,
    markAllAlertsAsRead,
    recommendations,
    primaryRecommendation,
    refreshAll,
    refreshAirQuality,
    refreshHotspots,
    lastUpdatedAt,
  };

  return <FireguardContext.Provider value={value}>{children}</FireguardContext.Provider>;
};

export function useFireguard(): FireguardContextValue {
  const ctx = useContext(FireguardContext);
  if (!ctx) {
    throw new Error('useFireguard must be used within a FireguardProvider');
  }
  return ctx;
}
