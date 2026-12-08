import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  LayoutAnimation,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppColors, withAlpha } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { GeoUtils } from '../../../core/utils/geoUtils';
import { useFireguard } from '../../../state/FireguardContext';
import {
  getAqiCategoryColor,
  getAqiCategoryLabel,
} from '../../air_quality/data/airQualityModel';
import {
  getHotspotConfidenceLabel,
  getHotspotStatusColor,
  HotspotConfidence,
} from '../../hotspots/data/hotspotModel';
import { formatLocationDisplayName } from '../../profile/data/locationPreset';
import {
  getRecommendationPriorityColor,
  getRecommendationPriorityLabel,
} from '../../recommendations/domain/recommendationModel';
import {
  AnimatedExpandSection,
  TactilePressable,
} from '../../shared/widgets/AnimatedMotion';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { StatusBadge } from '../../shared/widgets/StatusBadge';
import {
  CompassRoseDial,
  LiquidCircleGauge,
  RadialArcGauge,
  SegmentedProgressBar,
} from '../../shared/widgets/TelemetryGauges';
import {
  getWeatherDescription,
  getWindDirectionLabel,
} from '../../weather/data/weatherModel';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export const HomeScreen: React.FC = () => {
  const {
    locale,
    strings,
    selectedLocation,
    alertRadiusKm,
    airQuality,
    airQualityLoading,
    hotspots,
    hotspotsLoading,
    weather,
    primaryRecommendation,
    recommendations,
    refreshAll,
    setCurrentTab,
    lastUpdatedAt,
  } = useFireguard();

  const [refreshing, setRefreshing] = useState(false);
  const [expandedHotspotId, setExpandedHotspotId] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const isWide = width >= 920;
  const isId = locale === 'id';

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  };

  const telemetry = useMemo(() => {
    const withinRadius = hotspots.filter(
      (h) => (h.distanceKm ?? 9999) <= alertRadiusKm,
    );
    const highestFrp = (withinRadius.length > 0 ? withinRadius : hotspots.slice(0, 5)).reduce(
      (max, h) => (h.frp > max ? h.frp : max),
      0,
    );
    const hasHighConf = withinRadius.some((h) => h.confidence === 'high');
    const hasNominalConf = withinRadius.some((h) => h.confidence === 'nominal');
    const topConfidence: HotspotConfidence | null = hasHighConf
      ? 'high'
      : hasNominalConf
        ? 'nominal'
        : withinRadius.length > 0
          ? 'low'
          : null;

    const aqiVal = airQuality?.usAqi ?? 48;
    let riskLevel: 'high' | 'moderate' | 'low' = 'low';
    if (hasHighConf || withinRadius.length >= 5 || aqiVal > 150) {
      riskLevel = 'high';
    } else if (withinRadius.length > 0 || aqiVal > 100) {
      riskLevel = 'moderate';
    }

    const riskColor =
      riskLevel === 'high'
        ? AppColors.emberVermilion
        : riskLevel === 'moderate'
          ? AppColors.amberGold
          : AppColors.signalLime;

    const riskLabel =
      riskLevel === 'high'
        ? isId
          ? 'KRITIS'
          : 'CRITICAL'
        : riskLevel === 'moderate'
          ? isId
            ? 'WASPADA'
            : 'MODERATE'
          : isId
            ? 'AMAN'
            : 'NORMAL';

    // Clearance index: 100% when 0 nearby hotspots & low AQI
    const clearancePct = Math.max(
      12,
      Math.min(98, Math.round(100 - withinRadius.length * 8 - Math.max(0, aqiVal - 40) * 0.25)),
    );

    return {
      withinRadiusCount: withinRadius.length,
      totalNationalCount: hotspots.length,
      highestFrp,
      topConfidence,
      nearestKm: hotspots[0]?.distanceKm,
      riskLevel,
      riskColor,
      riskLabel,
      clearancePct,
    };
  }, [hotspots, alertRadiusKm, airQuality, isId]);

  const aqiVal = airQuality?.usAqi ?? 48;
  const aqiColor = getAqiCategoryColor(aqiVal);
  const humidityVal = weather?.relativeHumidity ?? 75;
  const pm25Val = airQuality?.pm2_5 ?? 13.5;

  // 1. Primary Operations Inspector Panel (inspired by Haulix TX-4821-HX panel)
  const inspectorPanel = (
    <EditorialCard padding={18}>
      <View style={styles.inspectorTop}>
        <View style={styles.inspectorTitleCol}>
          <View style={styles.sectorTagRow}>
            <Text style={styles.sectorCode}>
              {selectedLocation.id.toUpperCase().replace('_', '-')}
            </Text>
            <View style={styles.dotSep} />
            <Text style={styles.coordMono} numberOfLines={1}>
              {GeoUtils.formatCoordinate(selectedLocation.latitude, selectedLocation.longitude)}
            </Text>
          </View>
          <Text style={styles.locationHeading} numberOfLines={1}>
            {formatLocationDisplayName(selectedLocation)}
          </Text>
        </View>
        <StatusBadge label={telemetry.riskLabel} color={telemetry.riskColor} />
      </View>

      <View style={styles.progressSection}>
        <SegmentedProgressBar
          label={
            isId
              ? `Indeks Keamanan Zona (${Math.round(alertRadiusKm)} km)`
              : `Zone Safety Clearance (${Math.round(alertRadiusKm)} km)`
          }
          rightValue={`${telemetry.clearancePct}%`}
          ratio={telemetry.clearancePct / 100}
          color={telemetry.riskColor}
        />
      </View>

      {/* Dual Gauges Row: Radial Speedometer (AQI) + Liquid Tank (Humidity/PM2.5) */}
      <View style={styles.gaugesRow}>
        {airQualityLoading && !airQuality ? (
          <View style={styles.gaugeLoader}>
            <ActivityIndicator color={AppColors.signalLime} />
          </View>
        ) : (
          <>
            <RadialArcGauge
              title={isId ? 'Indeks AQI' : 'Air Quality'}
              topRightTag="Max 300"
              valueText={String(aqiVal)}
              unitText={getAqiCategoryLabel(aqiVal, isId)}
              progress={Math.min(1, aqiVal / 300)}
              accentColor={aqiColor}
              size={112}
            />
            <LiquidCircleGauge
              title={isId ? 'Kelembapan' : 'Humidity'}
              topRightTag={`PM2.5 ${pm25Val.toFixed(0)}`}
              valueText={`${humidityVal}%`}
              unitText={
                weather
                  ? `${weather.temperature.toFixed(1)}°C`
                  : isId
                    ? 'Atmosfer'
                    : 'Ambient'
              }
              fillRatio={humidityVal / 100}
              fillColor={AppColors.amberGold}
              size={112}
            />
          </>
        )}
      </View>

      {/* Signature Haulix Amber/Lime Callout Box */}
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => setCurrentTab(2)}
        style={[
          styles.calloutBox,
          {
            backgroundColor: withAlpha(
              getRecommendationPriorityColor(primaryRecommendation.priority),
              0.09,
            ),
            borderColor: withAlpha(
              getRecommendationPriorityColor(primaryRecommendation.priority),
              0.26,
            ),
          },
        ]}
      >
        <Ionicons
          name="warning-outline"
          size={16}
          color={getRecommendationPriorityColor(primaryRecommendation.priority)}
          style={{ marginTop: 1 }}
        />
        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.calloutTitle,
              { color: getRecommendationPriorityColor(primaryRecommendation.priority) },
            ]}
            numberOfLines={1}
          >
            {primaryRecommendation.title}
          </Text>
          <Text style={styles.calloutDesc} numberOfLines={2}>
            {primaryRecommendation.description}
          </Text>
        </View>
      </TouchableOpacity>
    </EditorialCard>
  );

  // 2. 4-Slot Sector Telemetry Matrix (inspired by Haulix Cargo Layout Grid)
  const sectorMatrixPanel = (
    <EditorialCard padding={18}>
      <View style={styles.panelHeaderRow}>
        <View style={styles.panelTitleGroup}>
          <Ionicons name="layers-outline" size={16} color={AppColors.secondaryText} />
          <Text style={styles.panelTitle}>
            {isId ? 'Matriks Telemetri Sektor' : 'Sector Telemetry Matrix'}
          </Text>
        </View>
        {weather && (
          <CompassRoseDial
            degrees={weather.windDirection}
            directionLabel={getWindDirectionLabel(weather.windDirection, isId)}
            subLabel={`${weather.windSpeed.toFixed(0)} km/h`}
            size={54}
          />
        )}
      </View>

      <View style={styles.matrixGrid}>
        <MatrixSlot
          code="MET-01"
          icon="thermometer-outline"
          title={isId ? 'Suhu & Cuaca' : 'Temp & Sky'}
          value={weather ? `${weather.temperature.toFixed(1)}°C` : '—'}
          sub={weather ? getWeatherDescription(weather.weatherCode, isId) : 'Open-Meteo'}
          badge={isId ? 'Stabil' : 'Normal'}
          badgeColor={AppColors.signalLime}
        />
        <MatrixSlot
          code="WND-02"
          icon="navigate-outline"
          title={isId ? 'Vektor Angin' : 'Wind Vector'}
          value={
            weather
              ? `${weather.windSpeed.toFixed(0)} km/h ${getWindDirectionLabel(weather.windDirection, isId)}`
              : '—'
          }
          sub={weather ? `${weather.windDirection}° Azimuth` : '10m Surface'}
          badge={weather && weather.windSpeed > 25 ? (isId ? 'Kencang' : 'High') : 'Normal'}
          badgeColor={
            weather && weather.windSpeed > 25 ? AppColors.amberGold : AppColors.signalLime
          }
        />
        <MatrixSlot
          code="SAT-03"
          icon="flame-outline"
          title={isId ? `Titik (${Math.round(alertRadiusKm)} km)` : `Local (${Math.round(alertRadiusKm)} km)`}
          value={String(telemetry.withinRadiusCount)}
          sub={
            isId
              ? `${telemetry.totalNationalCount} terdeteksi nasional`
              : `${telemetry.totalNationalCount} national detections`
          }
          badge={
            telemetry.withinRadiusCount > 0
              ? isId
                ? 'Aktif'
                : 'Active'
              : isId
                ? 'Bersih'
                : 'Clear'
          }
          badgeColor={
            telemetry.withinRadiusCount > 0 ? AppColors.emberVermilion : AppColors.signalLime
          }
          onPress={() => setCurrentTab(1)}
        />
        <MatrixSlot
          code="FRP-04"
          icon="flash-outline"
          title={isId ? 'Daya Radiasi' : 'Peak FRP'}
          value={`${telemetry.highestFrp.toFixed(1)} MW`}
          sub={
            telemetry.nearestKm !== undefined
              ? strings.nearestHotspot(telemetry.nearestKm.toFixed(1))
              : 'VIIRS / MODIS'
          }
          badge={
            telemetry.topConfidence
              ? getHotspotConfidenceLabel(telemetry.topConfidence, isId)
              : 'VIIRS'
          }
          badgeColor={
            telemetry.highestFrp > 15 ? AppColors.emberVermilion : AppColors.amberGold
          }
          onPress={() => setCurrentTab(1)}
        />
      </View>
    </EditorialCard>
  );

  // 3. Interactive Expandable Hotspot & Advisory Accordion (inspired by Haulix Packages list)
  const topHotspots = hotspots.slice(0, 5);
  const expandableFeedPanel = (
    <EditorialCard padding={18}>
      <View style={styles.panelHeaderRow}>
        <View>
          <View style={styles.panelTitleGroup}>
            <Ionicons name="flame-outline" size={16} color={AppColors.amberGold} />
            <Text style={styles.panelTitle}>
              {isId ? 'Anomali Termal Terdekat' : 'Nearest Thermal Anomalies'}
            </Text>
          </View>
          <Text style={styles.panelSubCount}>
            {isId
              ? `Menampilkan ${topHotspots.length} dari ${hotspots.length} titik se-Indonesia`
              : `Showing ${topHotspots.length} of ${hotspots.length} Indonesia hotspots`}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.ghostPillBtn}
          onPress={() => setCurrentTab(1)}
          activeOpacity={0.8}
        >
          <Text style={styles.ghostPillText}>
            {isId ? 'Peta Penuh' : 'Full Map'}
          </Text>
          <Ionicons name="arrow-forward" size={12} color={AppColors.primaryText} />
        </TouchableOpacity>
      </View>

      {hotspotsLoading && hotspots.length === 0 ? (
        <View style={styles.gaugeLoader}>
          <ActivityIndicator color={AppColors.amberGold} />
        </View>
      ) : topHotspots.length === 0 ? (
        <View style={styles.emptyFeedBox}>
          <Text style={AppTypography.bodyMedium}>{strings.noHotspotsNearby}</Text>
        </View>
      ) : (
        <View style={styles.accordionList}>
          {topHotspots.map((hs, idx) => {
            const expanded = expandedHotspotId === hs.id || (expandedHotspotId === null && idx === 0);
            const confColor = getHotspotStatusColor(hs.confidence);
            const confLabel =
              hs.confidence === 'high'
                ? isId
                  ? 'Tinggi'
                  : 'Critical'
                : hs.confidence === 'nominal'
                  ? isId
                    ? 'Sedang'
                    : 'High'
                  : isId
                    ? 'Rendah'
                    : 'Normal';

            return (
              <TactilePressable
                key={hs.id}
                scaleTo={0.985}
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  }
                  setExpandedHotspotId(expanded ? '__none__' : hs.id);
                }}
                style={[
                  styles.accordionCard,
                  expanded && styles.accordionCardExpanded,
                ]}
              >
                <View style={styles.accordionTopRow}>
                  <View style={styles.accordionIconBox}>
                    <Ionicons name="radio-outline" size={17} color={confColor} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.accordionCode} numberOfLines={1}>
                      {hs.id}
                    </Text>
                    <Text style={styles.accordionSub} numberOfLines={1}>
                      {hs.satellite} • {hs.instrument}
                    </Text>
                  </View>
                  <StatusBadge label={confLabel} color={confColor} showDot={false} />
                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={15}
                    color={AppColors.secondaryText}
                  />
                </View>

                <View style={styles.accordionChipsRow}>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>
                      {hs.distanceKm !== undefined
                        ? GeoUtils.formatDistance(hs.distanceKm, isId)
                        : '—'}
                    </Text>
                  </View>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>{hs.brightness.toFixed(1)} K</Text>
                  </View>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>FRP {hs.frp.toFixed(1)} MW</Text>
                  </View>
                </View>

                {expanded && (
                  <AnimatedExpandSection style={styles.expandedBody}>
                    <View style={styles.expandedGrid}>
                      <View style={styles.expandedCol}>
                        <Text style={styles.expandedLabel}>{strings.coordinates}</Text>
                        <Text style={styles.expandedVal}>
                          {GeoUtils.formatCoordinate(hs.latitude, hs.longitude)}
                        </Text>
                      </View>
                      <View style={styles.expandedCol}>
                        <Text style={styles.expandedLabel}>{strings.observationTime}</Text>
                        <Text style={styles.expandedVal}>
                          {DateFormatters.timeAgo(hs.acquisitionTime, isId)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.expandedAmberNote}>
                      <Ionicons name="alert-circle-outline" size={14} color={AppColors.amberGold} />
                      <Text style={styles.expandedAmberText}>
                        {strings.satelliteDisclaimer}
                      </Text>
                    </View>

                    <View style={styles.expandedActions}>
                      <TouchableOpacity
                        style={styles.expandedActionBtn}
                        onPress={() => setCurrentTab(1)}
                      >
                        <Ionicons name="navigate-outline" size={13} color={AppColors.primaryText} />
                        <Text style={styles.expandedActionText}>
                          {isId ? 'Inspeksi di Radar Peta' : 'Inspect on Radar Map'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </AnimatedExpandSection>
                )}
              </TactilePressable>
            );
          })}
        </View>
      )}
    </EditorialCard>
  );

  // 4. Compact Field Protocol Checklist
  const protocolPanel = (
    <EditorialCard padding={18}>
      <View style={styles.panelTitleGroup}>
        <Ionicons name="shield-checkmark-outline" size={16} color={AppColors.signalLime} />
        <Text style={styles.panelTitle}>
          {isId ? 'Protokol Keselamatan Lapangan' : 'Field Safety Protocols'}
        </Text>
      </View>
      <View style={{ height: 12 }} />
      <View style={styles.protocolList}>
        {recommendations.map((rec) => {
          const c = getRecommendationPriorityColor(rec.priority);
          return (
            <View key={rec.id} style={styles.protocolItem}>
              <View style={[styles.protocolDot, { backgroundColor: c }]} />
              <View style={{ flex: 1 }}>
                <View style={styles.protocolHeader}>
                  <Text style={styles.protocolTitle}>{rec.title}</Text>
                  <StatusBadge
                    label={getRecommendationPriorityLabel(rec.priority, isId)}
                    color={c}
                    showDot={false}
                  />
                </View>
                <Text style={styles.protocolDesc}>{rec.description}</Text>
              </View>
            </View>
          );
        })}
      </View>
    </EditorialCard>
  );

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={AppColors.pureWhite}
            colors={[AppColors.signalLime]}
          />
        }
      >
        <View style={styles.containerMax}>
          {/* Top Operations Dashboard Title Row */}
          <View style={styles.dashboardHeader}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={AppTypography.pageTitle}>
                {isId ? 'Dasbor Operasi' : 'Operations Dashboard'}
              </Text>
              <Text style={styles.dashboardSub} numberOfLines={1}>
                {isId ? 'Ikhtisar telemetri real-time' : 'Real-time telemetry overview'} •{' '}
                {strings.updatedLabel} {DateFormatters.timeAgo(lastUpdatedAt, isId)}
              </Text>
            </View>

            <TactilePressable
              style={styles.whiteCtaBtn}
              onPress={() => setCurrentTab(1)}
            >
              <Ionicons name="compass" size={15} color={AppColors.inkDark} />
              <Text style={styles.whiteCtaText}>
                {isId ? 'Buka Radar' : 'Live Radar'}
              </Text>
            </TactilePressable>
          </View>

          {isWide ? (
            <View style={styles.desktopGrid}>
              <View style={styles.desktopLeftCol}>
                {inspectorPanel}
                <View style={styles.gap16} />
                {sectorMatrixPanel}
                <View style={styles.gap16} />
                {protocolPanel}
              </View>
              <View style={styles.desktopRightCol}>{expandableFeedPanel}</View>
            </View>
          ) : (
            <View>
              {inspectorPanel}
              <View style={styles.gap14} />
              {sectorMatrixPanel}
              <View style={styles.gap14} />
              {expandableFeedPanel}
              <View style={styles.gap14} />
              {protocolPanel}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const MatrixSlot: React.FC<{
  code: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  value: string;
  sub: string;
  badge: string;
  badgeColor: string;
  onPress?: () => void;
}> = ({ code, icon, title, value, sub, badge, badgeColor, onPress }) => {
  const inner = (
    <>
      <View style={styles.slotTop}>
        <View style={styles.slotCodeRow}>
          <Ionicons name={icon} size={13} color={badgeColor} />
          <Text style={styles.slotCode}>{code}</Text>
        </View>
        <View
          style={[
            styles.slotMiniPill,
            { backgroundColor: withAlpha(badgeColor, 0.14) },
          ]}
        >
          <Text style={[styles.slotMiniPillText, { color: badgeColor }]}>{badge}</Text>
        </View>
      </View>
      <Text style={styles.slotTitle} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.slotValue} numberOfLines={1}>
        {value}
      </Text>
      <Text style={styles.slotSub} numberOfLines={1}>
        {sub}
      </Text>
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity style={styles.matrixSlot} onPress={onPress} activeOpacity={0.82}>
        {inner}
      </TouchableOpacity>
    );
  }
  return <View style={styles.matrixSlot}>{inner}</View>;
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
  },
  containerMax: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
  },
  dashboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  dashboardSub: {
    marginTop: 3,
    fontSize: 12,
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  whiteCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppColors.pureWhite,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  whiteCtaText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: AppColors.inkDark,
  },
  desktopGrid: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'flex-start',
  },
  desktopLeftCol: {
    flex: 1.12,
  },
  desktopRightCol: {
    flex: 0.95,
  },
  gap14: {
    height: 14,
  },
  gap16: {
    height: 16,
  },
  inspectorTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  inspectorTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  sectorTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectorCode: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: AppColors.secondaryText,
  },
  dotSep: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: AppColors.tertiaryText,
  },
  coordMono: {
    fontSize: 11,
    color: AppColors.tertiaryText,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  locationHeading: {
    marginTop: 4,
    fontSize: 18,
    fontWeight: '700',
    color: AppColors.primaryText,
    letterSpacing: -0.3,
  },
  progressSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
  },
  gaugesRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  gaugeLoader: {
    height: 120,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calloutBox: {
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  calloutTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  calloutDesc: {
    marginTop: 2,
    fontSize: 11.5,
    color: AppColors.secondaryText,
    lineHeight: 16,
  },
  panelHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  panelTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  panelTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  panelSubCount: {
    marginTop: 3,
    fontSize: 11.5,
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  ghostPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorderStrong,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  ghostPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  matrixGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  matrixSlot: {
    width: '48.6%',
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    padding: 12,
  },
  slotTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  slotCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  slotCode: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: AppColors.tertiaryText,
    fontVariant: ['tabular-nums'],
  },
  slotMiniPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  slotMiniPillText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  slotTitle: {
    marginTop: 6,
    fontSize: 11.5,
    color: AppColors.secondaryText,
  },
  slotValue: {
    marginTop: 3,
    fontSize: 17,
    fontWeight: '700',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  slotSub: {
    marginTop: 3,
    fontSize: 10.5,
    color: AppColors.tertiaryText,
    fontVariant: ['tabular-nums'],
  },
  emptyFeedBox: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  accordionList: {
    gap: 10,
  },
  accordionCard: {
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    padding: 13,
  },
  accordionCardExpanded: {
    borderColor: AppColors.hairlineBorderStrong,
    backgroundColor: '#22252C',
  },
  accordionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  accordionIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accordionCode: {
    fontSize: 13,
    fontWeight: '700',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  accordionSub: {
    marginTop: 1,
    fontSize: 11,
    color: AppColors.secondaryText,
  },
  accordionChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  metaChip: {
    backgroundColor: AppColors.surfaceCard,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
  },
  metaChipText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  expandedBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
  },
  expandedGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  expandedCol: {
    flex: 1,
  },
  expandedLabel: {
    fontSize: 10,
    color: AppColors.tertiaryText,
    fontWeight: '600',
  },
  expandedVal: {
    marginTop: 2,
    fontSize: 12,
    color: AppColors.primaryText,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  expandedAmberNote: {
    marginTop: 10,
    backgroundColor: withAlpha(AppColors.amberGold, 0.09),
    borderWidth: 1,
    borderColor: withAlpha(AppColors.amberGold, 0.24),
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  expandedAmberText: {
    flex: 1,
    fontSize: 11,
    color: AppColors.secondaryText,
    lineHeight: 15,
  },
  expandedActions: {
    marginTop: 10,
    flexDirection: 'row',
  },
  expandedActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorderStrong,
    borderRadius: 10,
    paddingVertical: 8,
  },
  expandedActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  protocolList: {
    gap: 12,
  },
  protocolItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
  },
  protocolDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 5,
  },
  protocolHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  protocolTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  protocolDesc: {
    marginTop: 4,
    fontSize: 11.5,
    color: AppColors.secondaryText,
    lineHeight: 16,
  },
});
