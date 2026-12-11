import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { withAlpha } from '../../../core/theme/colors';
import { useAppTheme, useThemeStyles, type ThemeColors } from '../../../core/theme/AppThemeContext';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { GeoUtils } from '../../../core/utils/geoUtils';
import { useFireguard } from '../../../state/FireguardContext';
import { getAqiCategoryColor, getAqiCategoryLabel } from '../../air_quality/data/airQualityModel';
import { airQualityRepository } from '../../air_quality/data/airQualityRepository';
import {
  getHotspotConfidenceLabel,
  getHotspotStatusColor,
  HotspotModel,
} from '../../hotspots/data/hotspotModel';
import { formatLocationDisplayName } from '../../profile/data/locationPreset';
import {
  AnimatedHudEntrance,
  TactilePressable,
} from '../../shared/widgets/AnimatedMotion';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { StatusBadge } from '../../shared/widgets/StatusBadge';
import { CompassRoseDial } from '../../shared/widgets/TelemetryGauges';
import { getWindDirectionLabel } from '../../weather/data/weatherModel';
import { LeafletMapView, MapCommand, RegionalAqiPoint } from './LeafletMapView';

const DetailRow: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  const { colors } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
      <Text style={{ flex: 1, fontSize: 12.5, color: colors.secondaryText }}>{label}</Text>
      <Text
        style={{
          flexShrink: 1,
          fontSize: 13,
          fontWeight: '600',
          color: colors.primaryText,
          textAlign: 'right',
          fontVariant: ['tabular-nums'],
        }}
      >
        {value}
      </Text>
    </View>
  );
};

type MapFilter = 'all' | 'highConfidenceOnly' | 'mediumConfidence' | 'within50km';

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
  const { colors, mode } = useAppTheme();
  const styles = useThemeStyles(createStyles);
  const {
    strings,
    selectedLocation,
    hotspots,
    alertRadiusKm,
    weather,
    refreshAll,
    focusedHotspot,
    clearFocusedHotspot,
  } = useFireguard();

  const { width } = useWindowDimensions();
  const isDesktopHud = width >= 720;
  const isId = strings.isId;

  const [filter, setFilter] = useState<MapFilter>('all');
  const [showHotspots, setShowHotspots] = useState(true);
  const [showAirQuality, setShowAirQuality] = useState(true);
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotModel | null>(null);
  const [selectedAqiPoint, setSelectedAqiPoint] = useState<RegionalAqiPoint | null>(null);
  const [mapCommand, setMapCommand] = useState<MapCommand | null>(null);
  // Hanya titik dengan data nyata yang ditampilkan; tidak ada nilai AQI cadangan.
  const [regionalPoints, setRegionalPoints] = useState<readonly RegionalAqiPoint[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const live = await Promise.all(
        REGIONAL_AQI_POINTS.map(async (pt) => {
          try {
            const aq = await airQualityRepository.fetchAirQuality(pt.lat, pt.lon);
            return {
              ...pt,
              aqi: aq.usAqi,
              pm25: aq.pm2_5,
              cat: getAqiCategoryLabel(aq.usAqi, isId),
            };
          } catch {
            return null;
          }
        }),
      );
      if (active) {
        setRegionalPoints(live.filter((p): p is RegionalAqiPoint => p !== null));
      }
    })();
    return () => {
      active = false;
    };
  }, [isId]);

  const counts = useMemo(
    () => ({
      all: hotspots.length,
      high: hotspots.filter((h) => h.confidence === 'high').length,
      medium: hotspots.filter((h) => h.confidence === 'nominal').length,
      withinRadius: hotspots.filter((h) => (h.distanceKm ?? 9999) <= alertRadiusKm).length,
    }),
    [hotspots, alertRadiusKm],
  );

  const filteredHotspots = useMemo(() => {
    return hotspots.filter((h) => {
      switch (filter) {
        case 'all':
          return true;
        case 'highConfidenceOnly':
          return h.confidence === 'high';
        case 'mediumConfidence':
          return h.confidence === 'nominal';
        case 'within50km':
          return (h.distanceKm ?? 9999) <= alertRadiusKm;
      }
    });
  }, [hotspots, filter, alertRadiusKm]);

  const sendCamera = (lat: number, lon: number, zoom: number) => {
    setMapCommand({ id: Date.now(), lat, lon, zoom });
  };

  useEffect(() => {
    if (!focusedHotspot) return;
    setFilter('all');
    setShowHotspots(true);
    setSelectedAqiPoint(null);
    setSelectedHotspot(focusedHotspot);
    setMapCommand({
      id: Date.now(),
      lat: focusedHotspot.latitude,
      lon: focusedHotspot.longitude,
      zoom: 11,
    });
    clearFocusedHotspot();
  }, [focusedHotspot, clearFocusedHotspot]);

  return (
    <View style={styles.root}>
      {/* Operations Filter & Switch Bar */}
      <View style={styles.opsBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.opsBarInner}
        >
          {(
            [
              [strings.mapFilterAll, counts.all, 'all'],
              [strings.mapFilterHighConf, counts.high, 'highConfidenceOnly'],
              [isId ? 'Sedang' : 'Medium', counts.medium, 'mediumConfidence'],
              [`${Math.round(alertRadiusKm)} km`, counts.withinRadius, 'within50km'],
            ] as const
          ).map(([label, count, mode]) => {
            const active = filter === mode;
            return (
              <TactilePressable
                key={mode}
                style={[styles.countPill, active && styles.countPillActive]}
                onPress={() => setFilter(mode)}
              >
                <Text style={[styles.countPillLabel, active && styles.countPillLabelActive]}>
                  {label}
                </Text>
                <View style={[styles.countBadge, active && styles.countBadgeActive]}>
                  <Text style={[styles.countBadgeText, active && styles.countBadgeTextActive]}>
                    {count}
                  </Text>
                </View>
              </TactilePressable>
            );
          })}

          <View style={styles.barDivider} />

          <View style={styles.toggleItem}>
            <Text style={styles.toggleLabel}>
              {isId ? 'Titik Api' : 'Hotspots'}
            </Text>
            <Switch
              value={showHotspots}
              onValueChange={setShowHotspots}
              trackColor={{ false: colors.surfaceNested, true: colors.signalLime }}
              thumbColor={colors.pureWhite}
            />
          </View>

          <View style={styles.toggleItem}>
            <Text style={styles.toggleLabel}>{isId ? 'Udara (AQI)' : 'Air (AQI)'}</Text>
            <Switch
              value={showAirQuality}
              onValueChange={setShowAirQuality}
              trackColor={{ false: colors.surfaceNested, true: colors.signalLime }}
              thumbColor={colors.pureWhite}
            />
          </View>
        </ScrollView>
      </View>

      {/* Full-Canvas Monochrome Map + Floating HUD */}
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
          themeMode={mode}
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

        {/* Kompas angin: hanya tampil bila data angin nyata tersedia */}
        {weather && (
          <View style={styles.compassFloating} pointerEvents="none">
            <CompassRoseDial
              degrees={weather.windDirection}
              directionLabel={getWindDirectionLabel(weather.windDirection, isId)}
              subLabel={`${weather.windSpeed.toFixed(0)} km/${isId ? 'jam' : 'h'}`}
              size={isDesktopHud ? 82 : 68}
            />
          </View>
        )}

        {/* Floating Vertical Map Tool Stack (Bottom-Right) */}
        {(!selectedHotspot && !selectedAqiPoint) || isDesktopHud ? (
          <View style={styles.toolStack}>
            <TouchableOpacity
              style={styles.toolBtn}
              onPress={() => sendCamera(-2.0, 118.0, 4)}
              accessibilityLabel={strings.mapGlobalReset}
            >
              <Ionicons name="globe-outline" size={18} color={colors.primaryText} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.toolBtn}
              onPress={() =>
                sendCamera(selectedLocation.latitude, selectedLocation.longitude, 9)
              }
              accessibilityLabel={strings.mapMyLocation}
            >
              <Ionicons name="locate" size={18} color={colors.signalLime} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.toolBtn}
              onPress={() => refreshAll()}
              accessibilityLabel={strings.mapRefresh}
            >
              <Ionicons name="refresh" size={17} color={colors.secondaryText} />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Compact Legend Pill (Bottom-Left when HUD is closed) */}
        {!selectedHotspot && !selectedAqiPoint && (
          <View style={styles.legendFloating} pointerEvents="none">
            <View style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: colors.hotspotHigh }]} />
              <Text style={styles.legendText}>{isId ? 'Tinggi' : 'High'}</Text>
              <View style={[styles.legendDot, { backgroundColor: colors.hotspotNominal }]} />
              <Text style={styles.legendText}>{isId ? 'Sedang' : 'Medium'}</Text>
              <View style={[styles.legendDot, { backgroundColor: colors.hotspotLow }]} />
              <Text style={styles.legendText}>{isId ? 'Rendah' : 'Low'}</Text>
            </View>
            <Text style={styles.legendMeta} numberOfLines={1}>
              {formatLocationDisplayName(selectedLocation)} • © OSM • NASA FIRMS
            </Text>
          </View>
        )}

        {/* Selected Hotspot HUD Telemetry Inspector (Top-Left on Desktop, Bottom Sheet on Mobile) */}
        {selectedHotspot && (
          <AnimatedHudEntrance
            triggerKey={selectedHotspot.id}
            fromDesktopLeft={isDesktopHud}
            style={isDesktopHud ? styles.hudLeftFloating : styles.hudBottomSheet}
          >
            <EditorialCard
              padding={16}
              backgroundColor={withAlpha(colors.surfaceCard, 0.96)}
              borderColor={colors.hairlineBorderStrong}
            >
              {!isDesktopHud && <View style={styles.sheetHandle} />}
              <View style={styles.hudHeader}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.hudCode} numberOfLines={1}>
                    {selectedHotspot.distanceKm !== undefined
                      ? isId
                        ? `${GeoUtils.formatDistance(selectedHotspot.distanceKm, isId)} dari lokasi Anda`
                        : `${GeoUtils.formatDistance(selectedHotspot.distanceKm, isId)} from you`
                      : isId
                        ? 'Titik api'
                        : 'Fire hotspot'}
                  </Text>
                  <Text style={styles.hudSub}>
                    {isId ? 'Terdeteksi' : 'Detected'}{' '}
                    {DateFormatters.timeAgo(selectedHotspot.acquisitionTime, isId)}
                  </Text>
                </View>
                <StatusBadge
                  label={`${isId ? 'Yakin' : 'Conf'}: ${
                    selectedHotspot.confidence === 'high'
                      ? isId
                        ? 'Tinggi'
                        : 'High'
                      : selectedHotspot.confidence === 'nominal'
                        ? isId
                          ? 'Sedang'
                          : 'Med'
                        : isId
                          ? 'Rendah'
                          : 'Low'
                  }`}
                  color={getHotspotStatusColor(selectedHotspot.confidence)}
                  showDot={false}
                />
                <TouchableOpacity
                  onPress={() => setSelectedHotspot(null)}
                  hitSlop={10}
                  style={styles.closeBtn}
                  accessibilityRole="button"
                  accessibilityLabel={isId ? 'Tutup' : 'Close'}
                >
                  <Ionicons name="close" size={18} color={colors.secondaryText} />
                </TouchableOpacity>
              </View>

              <View style={styles.detailList}>
                <DetailRow
                  label={isId ? 'Koordinat' : 'Coordinates'}
                  value={GeoUtils.formatCoordinate(
                    selectedHotspot.latitude,
                    selectedHotspot.longitude,
                  )}
                />
                <DetailRow
                  label={isId ? 'Daya radiasi api (FRP)' : 'Fire radiative power (FRP)'}
                  value={`${selectedHotspot.frp.toFixed(1)} MW`}
                />
                <DetailRow
                  label={isId ? 'Suhu piksel satelit' : 'Satellite pixel brightness'}
                  value={`${selectedHotspot.brightness.toFixed(0)} K`}
                />
                <DetailRow
                  label={isId ? 'Satelit' : 'Satellite'}
                  value={`${selectedHotspot.satellite} • ${selectedHotspot.instrument}`}
                />
              </View>

              <View style={styles.hudAmberBanner}>
                <Ionicons name="information-circle-outline" size={16} color={colors.amberGold} />
                <Text style={styles.hudAmberText}>
                  {strings.satelliteDisclaimer}
                </Text>
              </View>
            </EditorialCard>
          </AnimatedHudEntrance>
        )}

        {/* Selected City AQI HUD Card */}
        {selectedAqiPoint && (
          <AnimatedHudEntrance
            triggerKey={selectedAqiPoint.name}
            fromDesktopLeft={isDesktopHud}
            style={isDesktopHud ? styles.hudLeftFloating : styles.hudBottomSheet}
          >
            <EditorialCard
              padding={16}
              backgroundColor={withAlpha(colors.surfaceCard, 0.96)}
              borderColor={colors.hairlineBorderStrong}
            >
              {!isDesktopHud && <View style={styles.sheetHandle} />}
              <View style={styles.hudHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.hudCode}>{selectedAqiPoint.name}</Text>
                  <Text style={styles.hudSub}>Open-Meteo ECMWF CAMS</Text>
                </View>
                <StatusBadge
                  label={selectedAqiPoint.cat}
                  color={getAqiCategoryColor(selectedAqiPoint.aqi)}
                />
                <TouchableOpacity
                  onPress={() => setSelectedAqiPoint(null)}
                  hitSlop={10}
                  style={styles.closeBtn}
                >
                  <Ionicons name="close" size={16} color={colors.secondaryText} />
                </TouchableOpacity>
              </View>

              <View style={styles.mobileHudGrid}>
                <View style={styles.mobileHudTile}>
                  <Text style={styles.mobileHudLabel}>US EPA AQI</Text>
                  <Text style={styles.mobileHudVal}>{selectedAqiPoint.aqi}</Text>
                </View>
                <View style={styles.mobileHudTile}>
                  <Text style={styles.mobileHudLabel}>PM2.5</Text>
                  <Text style={styles.mobileHudVal}>
                    {selectedAqiPoint.pm25.toFixed(1)} Âµg/mÂ³
                  </Text>
                </View>
              </View>
            </EditorialCard>
          </AnimatedHudEntrance>
        )}
      </View>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  opsBar: {
    backgroundColor: colors.bgCanvas,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairlineBorder,
    paddingVertical: 9,
  },
  opsBarInner: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    borderRadius: 999,
    paddingLeft: 14,
    paddingRight: 8,
    minHeight: 44,
  },
  countPillActive: {
    backgroundColor: colors.signalLime,
    borderColor: colors.signalLime,
  },
  countPillLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondaryText,
  },
  countPillLabelActive: {
    color: colors.onAccent,
    fontWeight: '700',
  },
  countBadge: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  countBadgeActive: {
    backgroundColor: withAlpha(colors.onAccent, 0.12),
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  countBadgeTextActive: {
    color: colors.onAccent,
  },
  barDivider: {
    width: 1,
    height: 20,
    backgroundColor: colors.hairlineBorderStrong,
    marginHorizontal: 4,
  },
  toggleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.secondaryText,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  compassFloating: {
    position: 'absolute',
    top: 14,
    right: 14,
  },
  toolStack: {
    position: 'absolute',
    right: 14,
    bottom: 18,
    backgroundColor: colors.surfaceCard,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.hairlineBorderStrong,
    padding: 4,
    gap: 4,
  },
  toolBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendFloating: {
    position: 'absolute',
    left: 14,
    bottom: 18,
    maxWidth: 265,
    backgroundColor: colors.surfaceCard,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryText,
    marginRight: 4,
  },
  legendMeta: {
    marginTop: 4,
    fontSize: 11.5,
    color: colors.secondaryText,
  },
  hudLeftFloating: {
    position: 'absolute',
    top: 14,
    left: 14,
    width: 348,
  },
  hudBottomSheet: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 14,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.hairlineBorderStrong,
    alignSelf: 'center',
    marginBottom: 10,
  },
  hudHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hudCode: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  hudSub: {
    marginTop: 1,
    fontSize: 12,
    color: colors.secondaryText,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailList: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.hairlineBorder,
    gap: 8,
  },
  mobileHudGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  mobileHudTile: {
    flex: 1,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    padding: 10,
  },
  mobileHudLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondaryText,
  },
  mobileHudVal: {
    marginTop: 3,
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  hudAmberBanner: {
    marginTop: 10,
    backgroundColor: withAlpha(colors.amberGold, 0.09),
    borderWidth: 1,
    borderColor: withAlpha(colors.amberGold, 0.25),
    borderRadius: 10,
    padding: 9,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  hudAmberText: {
    flex: 1,
    fontSize: 12,
    color: colors.secondaryText,
    lineHeight: 17,
  },
});
