import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppColors, withAlpha } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { GeoUtils } from '../../../core/utils/geoUtils';
import { useFireguard } from '../../../state/FireguardContext';
import {
  getHotspotConfidenceLabel,
  getHotspotStatusColor,
  HotspotModel,
} from '../../hotspots/data/hotspotModel';
import { airQualityRepository } from '../../air_quality/data/airQualityRepository';
import { getAqiCategoryLabel } from '../../air_quality/data/airQualityModel';
import { formatLocationDisplayName } from '../../profile/data/locationPreset';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { LeafletMapView, MapCommand, RegionalAqiPoint } from './LeafletMapView';

type MapFilter = 'all' | 'highConfidenceOnly' | 'mediumConfidence' | 'within25km' | 'within50km';
type MapLayerMode = 'combined' | 'hotspots' | 'airQuality' | 'baseOnly';

const REGIONAL_AQI_POINTS: readonly RegionalAqiPoint[] = [
  { name: 'Banda Aceh', lat: 5.5483, lon: 95.3238, aqi: 48, pm25: 12.4, cat: 'Baik' },
  { name: 'Medan', lat: 3.5952, lon: 98.6722, aqi: 85, pm25: 28.5, cat: 'Sedang' },
  { name: 'Pekanbaru', lat: 0.5071, lon: 101.4478, aqi: 60, pm25: 18.0, cat: 'Sedang' },
  { name: 'Palembang', lat: -2.9761, lon: 104.7754, aqi: 76, pm25: 24.1, cat: 'Sedang' },
  { name: 'Jakarta', lat: -6.2088, lon: 106.8456, aqi: 132, pm25: 48.0, cat: 'Sensitif' },
  { name: 'Surabaya', lat: -7.2575, lon: 112.7521, aqi: 92, pm25: 31.0, cat: 'Sedang' },
  { name: 'Denpasar', lat: -8.6705, lon: 115.2126, aqi: 42, pm25: 10.2, cat: 'Baik' },
  { name: 'Pontianak', lat: -0.0263, lon: 109.3425, aqi: 68, pm25: 20.3, cat: 'Sedang' },
  { name: 'Palangkaraya', lat: -2.2161, lon: 113.9135, aqi: 55, pm25: 15.1, cat: 'Sedang' },
  { name: 'Samarinda', lat: -0.5022, lon: 117.1536, aqi: 50, pm25: 13.0, cat: 'Baik' },
  { name: 'Makassar', lat: -5.1477, lon: 119.4327, aqi: 46, pm25: 11.8, cat: 'Baik' },
  { name: 'Manado', lat: 1.4748, lon: 124.8421, aqi: 38, pm25: 9.2, cat: 'Baik' },
  { name: 'Kupang', lat: -10.1772, lon: 123.607, aqi: 40, pm25: 9.8, cat: 'Baik' },
  { name: 'Ambon', lat: -3.6954, lon: 128.1814, aqi: 32, pm25: 7.5, cat: 'Baik' },
  { name: 'Jayapura', lat: -2.5916, lon: 140.669, aqi: 34, pm25: 8.1, cat: 'Baik' },
];

export const MapScreen: React.FC = () => {
  const {
    strings,
    selectedLocation,
    hotspots,
    alertRadiusKm,
    refreshAll,
  } = useFireguard();

  const [filter, setFilter] = useState<MapFilter>('all');
  const [layerMode, setLayerMode] = useState<MapLayerMode>('combined');
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotModel | null>(null);
  const [selectedAqiPoint, setSelectedAqiPoint] = useState<RegionalAqiPoint | null>(null);
  const [mapCommand, setMapCommand] = useState<MapCommand | null>(null);
  const [regionalPoints, setRegionalPoints] =
    useState<readonly RegionalAqiPoint[]>(REGIONAL_AQI_POINTS);

  // Replace the static baseline with live AQI from the API for every city
  useEffect(() => {
    let active = true;
    (async () => {
      const live = await Promise.all(
        REGIONAL_AQI_POINTS.map(async (pt) => {
          try {
            const aq = await airQualityRepository.fetchAirQuality(pt.lat, pt.lon);
            return { ...pt, aqi: aq.usAqi, pm25: aq.pm2_5, cat: getAqiCategoryLabel(aq.usAqi) };
          } catch {
            return pt;
          }
        }),
      );
      if (active) setRegionalPoints(live);
    })();
    return () => {
      active = false;
    };
  }, []);

  const showHotspots = layerMode === 'combined' || layerMode === 'hotspots';
  const showAirQuality = layerMode === 'combined' || layerMode === 'airQuality';

  const filteredHotspots = useMemo(() => {
    return hotspots.filter((h) => {
      switch (filter) {
        case 'all':
          return true;
        case 'highConfidenceOnly':
          return h.confidence === 'high';
        case 'mediumConfidence':
          return h.confidence === 'nominal';
        case 'within25km':
          return (h.distanceKm ?? 999) <= 25.0;
        case 'within50km':
          return (h.distanceKm ?? 999) <= 50.0;
      }
    });
  }, [hotspots, filter]);

  const sendCamera = (lat: number, lon: number, zoom: number) => {
    setMapCommand({ id: Date.now(), lat, lon, zoom });
  };

  return (
    <View style={styles.root}>
      {/* Compact Tactical Sub-bar */}
      <View style={styles.subBar}>
        <View style={styles.subBarLeft}>
          <Text style={AppTypography.microLabel}>{strings.mapTitle}</Text>
          <Text style={styles.subBarStats} numberOfLines={1}>
            {filteredHotspots.length} {strings.isId ? 'titik panas' : 'hotspots'} •{' '}
            {formatLocationDisplayName(selectedLocation)}
          </Text>
        </View>
        <View style={styles.appBarActions}>
          <TouchableOpacity
            style={styles.indoBtn}
            onPress={() => sendCamera(-2.0, 118.0, 4)}
            accessibilityLabel={strings.mapGlobalReset}
          >
            <Ionicons name="globe-outline" size={14} color={AppColors.skyCyan} />
            <Text style={styles.indoBtnText}>{strings.mapIndonesiaBtn}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => sendCamera(selectedLocation.latitude, selectedLocation.longitude, 9)}
            accessibilityLabel={strings.mapMyLocation}
          >
            <Ionicons name="locate" size={17} color={AppColors.primaryText} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => refreshAll()}
            accessibilityLabel={strings.mapRefresh}
          >
            <Ionicons name="refresh" size={17} color={AppColors.primaryText} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Map Stack */}
      <View style={styles.mapContainer}>
        <LeafletMapView
          centerLat={selectedLocation.latitude}
          centerLon={selectedLocation.longitude}
          alertRadiusKm={alertRadiusKm}
          showHotspots={showHotspots}
          showAirQuality={showAirQuality}
          hotspots={filteredHotspots}
          selectedHotspotId={selectedHotspot?.id ?? null}
          regionalAqiPoints={regionalPoints}
          mapCommand={mapCommand}
          onSelectHotspot={(hs) => {
            setSelectedHotspot(hs);
            setSelectedAqiPoint(null);
          }}
          onSelectAqiPoint={(pt) => {
            setSelectedAqiPoint(pt);
            setSelectedHotspot(null);
          }}
          onTapMap={() => {
            setSelectedHotspot(null);
            setSelectedAqiPoint(null);
          }}
        />

        {/* Top Filter & Layer Bar */}
        <View style={styles.topControls} pointerEvents="box-none">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
            {(
              [
                [strings.mapLayerCombined, 'combined'],
                [strings.mapLayerHotspots, 'hotspots'],
                [strings.mapLayerAirQuality, 'airQuality'],
                [strings.mapLayerBaseOnly, 'baseOnly'],
              ] as const
            ).map(([label, mode]) => {
              const active = layerMode === mode;
              return (
                <TouchableOpacity
                  key={mode}
                  style={[styles.layerPill, active && styles.layerPillActive]}
                  onPress={() => setLayerMode(mode)}
                >
                  <Text style={[styles.layerPillText, active && styles.layerPillTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {showHotspots && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.pillRow, { marginTop: 8 }]}
            >
              {(
                [
                  [strings.mapFilterAll, 'all'],
                  [strings.mapFilterHighConf, 'highConfidenceOnly'],
                  [strings.isId ? 'Sedang' : 'Medium', 'mediumConfidence'],
                  [strings.mapFilterWithin25km, 'within25km'],
                  [strings.mapFilterWithin50km, 'within50km'],
                ] as const
              ).map(([label, mode]) => {
                const active = filter === mode;
                return (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.filterChip, active && styles.filterChipActive]}
                    onPress={() => setFilter(mode)}
                  >
                    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Bottom-Left Dynamic Legend */}
        <View
          style={[
            styles.legendWrapper,
            { bottom: selectedHotspot || selectedAqiPoint ? 210 : 20 },
          ]}
        >
          <View style={styles.legendCard}>
            {showHotspots && (
              <>
                <Text style={styles.legendHeader}>{strings.mapLegendAnomaly}</Text>
                <LegendRow color={AppColors.hotspotHigh} label={strings.mapLegendHighConf} />
                <LegendRow color={AppColors.hotspotNominal} label={strings.mapLegendNominalConf} />
                <LegendRow color={AppColors.hotspotLow} label={strings.mapLegendLowConf} />
              </>
            )}
            {showHotspots && showAirQuality && <View style={styles.legendDivider} />}
            {showAirQuality && (
              <>
                <Text style={styles.legendHeader}>{strings.mapLegendAqi}</Text>
                <LegendRow color={AppColors.statusGood} label={strings.mapLegendGood} />
                <LegendRow color={AppColors.statusModerate} label={strings.mapLegendModerate} />
                <LegendRow
                  color={AppColors.statusUnhealthySensitive}
                  label={strings.mapLegendSensitive}
                />
                <LegendRow color={AppColors.statusUnhealthy} label={strings.mapLegendUnhealthy} />
              </>
            )}
            <View style={styles.legendDivider} />
            <Text style={styles.legendAttrib}>© OpenStreetMap • NASA FIRMS • Open-Meteo</Text>
          </View>
        </View>

        {/* Floating Quick Camera Controls (thumb-friendly on bottom-right) */}
        {!selectedHotspot && !selectedAqiPoint && (
          <View style={styles.fabGroup}>
            <TouchableOpacity
              style={styles.fabBtn}
              onPress={() => sendCamera(-2.0, 118.0, 4)}
              accessibilityLabel={strings.mapGlobalReset}
            >
              <Ionicons name="globe-outline" size={18} color={AppColors.skyCyan} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.fabBtn}
              onPress={() => sendCamera(selectedLocation.latitude, selectedLocation.longitude, 9)}
              accessibilityLabel={strings.mapMyLocation}
            >
              <Ionicons name="locate" size={18} color={AppColors.primaryText} />
            </TouchableOpacity>
          </View>
        )}

        {/* Hotspot Detail Panel */}
        {selectedHotspot && (
          <View style={styles.detailModalWrapper}>
            <EditorialCard
              padding={14}
              borderColor={withAlpha(AppColors.alertOrange, 0.4)}
              borderWidth={1.5}
            >
              <View style={styles.sheetHandle} />
              <View style={styles.detailHeader}>
                <View style={styles.detailTitleRow}>
                  <View
                    style={[
                      styles.detailIconBox,
                      { backgroundColor: withAlpha(getHotspotStatusColor(selectedHotspot.confidence), 0.12) },
                    ]}
                  >
                    <Ionicons
                      name="radio"
                      size={16}
                      color={getHotspotStatusColor(selectedHotspot.confidence)}
                    />
                  </View>
                  <View>
                    <Text style={styles.detailHeading}>{selectedHotspot.satellite}</Text>
                    <Text style={styles.detailSubheading}>{selectedHotspot.instrument}</Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setSelectedHotspot(null)} hitSlop={8}>
                  <Ionicons name="close" size={18} color={AppColors.primaryText} />
                </TouchableOpacity>
              </View>

              <View style={styles.detailDivider} />

              <View style={styles.detailGridRow}>
                <DetailCol
                  title={strings.coordinates}
                  value={GeoUtils.formatCoordinate(
                    selectedHotspot.latitude,
                    selectedHotspot.longitude,
                  )}
                />
                <DetailCol
                  title={strings.confidence}
                  value={getHotspotConfidenceLabel(selectedHotspot.confidence, strings.isId)}
                />
                <DetailCol
                  title={strings.distance}
                  value={
                    selectedHotspot.distanceKm !== undefined
                      ? GeoUtils.formatDistance(selectedHotspot.distanceKm, strings.isId)
                      : '—'
                  }
                />
              </View>

              <View style={[styles.detailGridRow, { marginTop: 8 }]}>
                <DetailCol
                  title={strings.brightness}
                  value={`${selectedHotspot.brightness.toFixed(1)} K`}
                />
                <DetailCol
                  title={strings.radiativePower}
                  value={`${selectedHotspot.frp.toFixed(1)} MW`}
                />
                <DetailCol
                  title={strings.observationTime}
                  value={DateFormatters.timeAgo(selectedHotspot.acquisitionTime, strings.isId)}
                />
              </View>
            </EditorialCard>
          </View>
        )}

        {/* Air Quality Detail Panel */}
        {selectedAqiPoint && (
          <View style={styles.detailModalWrapper}>
            <EditorialCard
              padding={14}
              borderColor={withAlpha(AppColors.statusModerate, 0.4)}
              borderWidth={1.5}
            >
              <View style={styles.sheetHandle} />
              <View style={styles.detailHeader}>
                <View style={styles.detailTitleRow}>
                  <View
                    style={[
                      styles.detailIconBox,
                      { backgroundColor: withAlpha(AppColors.statusModerate, 0.15) },
                    ]}
                  >
                    <Ionicons name="cloud-outline" size={16} color={AppColors.statusModerate} />
                  </View>
                  <View>
                    <Text style={styles.detailHeading}>
                      {selectedAqiPoint.name} — {strings.aqiCurrentTitle}
                    </Text>
                    <Text style={styles.detailSubheading}>
                      Open-Meteo Atmospheric Chemistry (ECMWF)
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={() => setSelectedAqiPoint(null)} hitSlop={8}>
                  <Ionicons name="close" size={18} color={AppColors.primaryText} />
                </TouchableOpacity>
              </View>

              <View style={styles.detailDivider} />

              <View style={styles.detailGridRow}>
                <DetailCol title={strings.mapIndexStandard} value={`US EPA AQI: ${selectedAqiPoint.aqi}`} />
                <DetailCol
                  title={strings.mapFineParticulate}
                  value={`PM2.5: ${selectedAqiPoint.pm25.toFixed(1)} µg/m³`}
                />
                <DetailCol title={strings.mapCategory} value={selectedAqiPoint.cat} />
              </View>
            </EditorialCard>
          </View>
        )}
      </View>
    </View>
  );
};

const LegendRow: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <View style={styles.legendRow}>
    <View style={[styles.legendDot, { backgroundColor: color }]} />
    <Text style={styles.legendText}>{label}</Text>
  </View>
);

const DetailCol: React.FC<{ title: string; value: string }> = ({ title, value }) => (
  <View style={styles.detailCol}>
    <Text style={styles.detailColTitle}>{title}</Text>
    <Text style={styles.detailColVal} numberOfLines={1}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
  },
  subBar: {
    backgroundColor: AppColors.surfaceCard,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.hairlineBorder,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subBarLeft: {
    flex: 1,
    minWidth: 0,
  },
  subBarStats: {
    fontSize: 12,
    fontWeight: '500',
    color: AppColors.primaryText,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  appBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  indoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  indoBtnText: {
    color: AppColors.primaryText,
    fontSize: 11,
    fontWeight: '600',
  },
  iconBtn: {
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 8,
    padding: 6,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  topControls: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
  },
  pillRow: {
    gap: 6,
    paddingRight: 16,
  },
  layerPill: {
    backgroundColor: 'rgba(17, 22, 29, 0.92)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
  },
  layerPillActive: {
    backgroundColor: AppColors.emberVermilion,
    borderColor: AppColors.emberVermilion,
  },
  layerPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  layerPillTextActive: {
    color: AppColors.pureWhite,
    fontWeight: '700',
  },
  filterChip: {
    backgroundColor: 'rgba(17, 22, 29, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
  },
  filterChipActive: {
    backgroundColor: AppColors.surfaceElevated,
    borderColor: AppColors.skyCyan,
  },
  filterChipText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  filterChipTextActive: {
    color: AppColors.skyCyan,
    fontWeight: '700',
  },
  legendWrapper: {
    position: 'absolute',
    left: 12,
  },
  legendCard: {
    backgroundColor: 'rgba(17, 22, 29, 0.94)',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
  },
  legendHeader: {
    fontSize: 9,
    fontWeight: '700',
    color: AppColors.secondaryText,
    letterSpacing: 1,
    marginBottom: 4,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 9.5,
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  legendDivider: {
    height: 1,
    backgroundColor: AppColors.hairlineBorder,
    marginVertical: 5,
  },
  legendAttrib: {
    fontSize: 8,
    color: AppColors.tertiaryText,
  },
  fabGroup: {
    position: 'absolute',
    right: 12,
    bottom: 20,
    gap: 8,
  },
  fabBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(17, 22, 29, 0.94)',
    borderWidth: 1,
    borderColor: AppColors.hairlineBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: AppColors.hairlineBorderStrong,
    alignSelf: 'center',
    marginBottom: 10,
  },
  detailModalWrapper: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 16,
    maxWidth: 460,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  detailIconBox: {
    padding: 6,
    borderRadius: 8,
  },
  detailHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  detailSubheading: {
    fontSize: 10.5,
    color: AppColors.secondaryText,
  },
  detailDivider: {
    height: 1,
    backgroundColor: AppColors.hairlineBorder,
    marginVertical: 8,
  },
  detailGridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  detailCol: {
    flex: 1,
  },
  detailColTitle: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: AppColors.secondaryText,
  },
  detailColVal: {
    marginTop: 2,
    fontSize: 11.5,
    fontWeight: '600',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
});
