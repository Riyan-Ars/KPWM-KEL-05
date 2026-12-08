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
} from '../../hotspots/data/hotspotModel';
import { formatLocationDisplayName } from '../../profile/data/locationPreset';
import {
  getRecommendationPriorityColor,
  getRecommendationPriorityLabel,
} from '../../recommendations/domain/recommendationModel';
import { AnimatedExpandSection, TactilePressable } from '../../shared/widgets/AnimatedMotion';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { StatusBadge } from '../../shared/widgets/StatusBadge';
import {
  getWeatherDescription,
  getWindDirectionLabel,
} from '../../weather/data/weatherModel';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type RiskLevel = 'high' | 'moderate' | 'low' | 'unknown';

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
  const radiusKm = Math.round(alertRadiusKm);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  };

  // Nilai nyata saja: tidak ada angka cadangan yang tampil seolah-olah data asli.
  const aqiVal: number | null = airQuality?.usAqi ?? null;
  const aqiColor = aqiVal !== null ? getAqiCategoryColor(aqiVal) : AppColors.secondaryText;
  const aqiLabel = aqiVal !== null ? getAqiCategoryLabel(aqiVal, isId) : null;
  const pm25Val = airQuality?.pm2_5 ?? null;

  const isInitialLoading =
    (airQualityLoading || hotspotsLoading) && !airQuality && hotspots.length === 0;
  const hasAnyData = airQuality !== null || hotspots.length > 0;

  const telemetry = useMemo(() => {
    const withinRadius = hotspots.filter((h) => (h.distanceKm ?? 9999) <= alertRadiusKm);
    const hasHighConf = withinRadius.some((h) => h.confidence === 'high');

    let riskLevel: RiskLevel = 'unknown';
    if (hasAnyData) {
      riskLevel = 'low';
      if (hasHighConf || withinRadius.length >= 5 || (aqiVal ?? 0) > 150) {
        riskLevel = 'high';
      } else if (withinRadius.length > 0 || (aqiVal ?? 0) > 100) {
        riskLevel = 'moderate';
      }
    }

    const riskColor =
      riskLevel === 'high'
        ? AppColors.emberVermilion
        : riskLevel === 'moderate'
          ? AppColors.amberGold
          : riskLevel === 'low'
            ? AppColors.signalLime
            : AppColors.secondaryText;

    const riskLabel =
      riskLevel === 'high'
        ? isId
          ? 'Bahaya'
          : 'Danger'
        : riskLevel === 'moderate'
          ? isId
            ? 'Waspada'
            : 'Be alert'
          : riskLevel === 'low'
            ? isId
              ? 'Aman'
              : 'Safe'
            : isId
              ? 'Data belum tersedia'
              : 'No data yet';

    return {
      withinRadiusCount: withinRadius.length,
      totalNationalCount: hotspots.length,
      nearestKm: hotspots[0]?.distanceKm,
      riskLevel,
      riskColor,
      riskLabel,
    };
  }, [hotspots, alertRadiusKm, aqiVal, hasAnyData, isId]);

  const summaryText = (() => {
    if (telemetry.riskLevel === 'unknown') {
      return isId
        ? 'Data belum bisa dimuat. Tarik layar ke bawah untuk mencoba lagi.'
        : 'Data could not be loaded. Pull down to try again.';
    }
    const fire =
      telemetry.withinRadiusCount > 0
        ? isId
          ? `${telemetry.withinRadiusCount} titik api dalam ${radiusKm} km dari lokasi Anda.`
          : `${telemetry.withinRadiusCount} fire hotspots within ${radiusKm} km of you.`
        : isId
          ? `Tidak ada titik api dalam ${radiusKm} km dari lokasi Anda.`
          : `No fire hotspots within ${radiusKm} km of you.`;
    const air = aqiLabel
      ? isId
        ? ` Kualitas udara: ${aqiLabel}.`
        : ` Air quality: ${aqiLabel}.`
      : isId
        ? ' Data kualitas udara belum tersedia.'
        : ' Air quality data is not available.';
    return fire + air;
  })();

  const updatedText = `${strings.updatedLabel} ${DateFormatters.timeAgo(lastUpdatedAt, isId)}`;
  const advisoryColor = getRecommendationPriorityColor(primaryRecommendation.priority);

  // 1. Jawaban utama: status, ringkasan, tindakan.
  const statusPanel = (
    <EditorialCard padding={20}>
      <Text style={styles.locationLabel} numberOfLines={1}>
        {formatLocationDisplayName(selectedLocation)}
      </Text>

      {isInitialLoading ? (
        <View style={styles.heroLoading}>
          <ActivityIndicator color={AppColors.signalLime} />
          <Text style={styles.summaryText}>{isId ? 'Memuat data terbaru…' : 'Loading latest data…'}</Text>
        </View>
      ) : (
        <>
          <View style={styles.statusRow}>
            <View style={[styles.statusDot, { backgroundColor: telemetry.riskColor }]} />
            <Text
              style={[styles.statusWord, { color: telemetry.riskColor }]}
              accessibilityRole="header"
            >
              {telemetry.riskLabel}
            </Text>
          </View>
          <Text style={styles.summaryText}>{summaryText}</Text>

          {telemetry.riskLevel !== 'unknown' && (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => setCurrentTab(2)}
              accessibilityRole="button"
              accessibilityLabel={`${primaryRecommendation.title}. ${primaryRecommendation.description}`}
              style={[
                styles.actionBox,
                {
                  backgroundColor: withAlpha(advisoryColor, 0.1),
                  borderColor: withAlpha(advisoryColor, 0.34),
                },
              ]}
            >
              <Ionicons name="alert-circle-outline" size={22} color={advisoryColor} />
              <View style={styles.actionTextCol}>
                <Text style={styles.actionTitle}>{primaryRecommendation.title}</Text>
                <Text style={styles.actionDesc}>{primaryRecommendation.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={AppColors.secondaryText} />
            </TouchableOpacity>
          )}
        </>
      )}

      <Text style={styles.freshness}>
        {updatedText} • {isId ? 'Sumber: NASA FIRMS, Open-Meteo' : 'Source: NASA FIRMS, Open-Meteo'}
      </Text>
    </EditorialCard>
  );

  // 2. Kondisi saat ini: daftar sederhana, tanpa kode teknis.
  const conditionsPanel = (
    <EditorialCard padding={4}>
      <ConditionRow
        icon="cloud-outline"
        color={aqiColor}
        label={isId ? 'Kualitas udara' : 'Air quality'}
        value={aqiVal !== null ? `${aqiLabel} (AQI ${aqiVal})` : isId ? 'Belum tersedia' : 'Not available'}
        note={pm25Val !== null ? `PM2.5 ${pm25Val.toFixed(0)} µg/m³` : undefined}
        onPress={() => setCurrentTab(3)}
      />
      <ConditionRow
        icon="flame-outline"
        color={telemetry.withinRadiusCount > 0 ? AppColors.emberVermilion : AppColors.signalLime}
        label={isId ? `Titik api (radius ${radiusKm} km)` : `Fire hotspots (${radiusKm} km radius)`}
        value={String(telemetry.withinRadiusCount)}
        note={
          telemetry.nearestKm !== undefined
            ? strings.nearestHotspot(telemetry.nearestKm.toFixed(1))
            : isId
              ? `${telemetry.totalNationalCount} terdeteksi se-Indonesia`
              : `${telemetry.totalNationalCount} detected nationwide`
        }
        onPress={() => setCurrentTab(1)}
      />
      <ConditionRow
        icon="navigate-outline"
        color={AppColors.skyCyan}
        label={isId ? 'Angin' : 'Wind'}
        value={
          weather
            ? `${weather.windSpeed.toFixed(0)} km/${isId ? 'jam' : 'h'} • ${getWindDirectionLabel(weather.windDirection, isId)}`
            : isId
              ? 'Belum tersedia'
              : 'Not available'
        }
        note={
          weather
            ? isId
              ? 'Angin membawa asap ke arah tersebut'
              : 'Smoke drifts in this direction'
            : undefined
        }
      />
      <ConditionRow
        icon="thermometer-outline"
        color={AppColors.amberGold}
        label={isId ? 'Suhu & kelembapan' : 'Temperature & humidity'}
        value={
          weather
            ? `${weather.temperature.toFixed(1)}°C • ${weather.relativeHumidity}%`
            : isId
              ? 'Belum tersedia'
              : 'Not available'
        }
        note={weather ? getWeatherDescription(weather.weatherCode, isId) : undefined}
        last
      />
    </EditorialCard>
  );

  // 3. Titik api terdekat; istilah teknis dipindah ke "Detail teknis".
  const topHotspots = hotspots.slice(0, 5);
  const hotspotPanel = (
    <EditorialCard padding={18}>
      <View style={styles.panelHeaderRow}>
        <View style={styles.flex1}>
          <Text style={styles.panelTitle} accessibilityRole="header">
            {isId ? 'Titik api terdekat' : 'Nearest fire hotspots'}
          </Text>
          <Text style={styles.panelSub}>
            {isId
              ? `${topHotspots.length} dari ${hotspots.length} titik se-Indonesia`
              : `${topHotspots.length} of ${hotspots.length} hotspots in Indonesia`}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.ghostPillBtn}
          onPress={() => setCurrentTab(1)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={isId ? 'Buka peta' : 'Open map'}
        >
          <Text style={styles.ghostPillText}>{isId ? 'Peta' : 'Map'}</Text>
          <Ionicons name="arrow-forward" size={14} color={AppColors.primaryText} />
        </TouchableOpacity>
      </View>

      {hotspotsLoading && hotspots.length === 0 ? (
        <View style={styles.listLoader}>
          <ActivityIndicator color={AppColors.amberGold} />
        </View>
      ) : topHotspots.length === 0 ? (
        <View style={styles.emptyFeedBox}>
          <Text style={AppTypography.bodyMedium}>{strings.noHotspotsNearby}</Text>
        </View>
      ) : (
        <View style={styles.accordionList}>
          {topHotspots.map((hs, idx) => {
            const expanded =
              expandedHotspotId === hs.id || (expandedHotspotId === null && idx === 0);
            const confColor = getHotspotStatusColor(hs.confidence);
            const distance =
              hs.distanceKm !== undefined ? GeoUtils.formatDistance(hs.distanceKm, isId) : '—';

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
                style={[styles.accordionCard, expanded && styles.accordionCardExpanded]}
              >
                <View style={styles.accordionTopRow}>
                  <Ionicons name="flame" size={20} color={confColor} />
                  <View style={styles.flex1}>
                    <Text style={styles.accordionTitle} numberOfLines={1}>
                      {isId ? `${distance} dari lokasi Anda` : `${distance} from you`}
                    </Text>
                    <Text style={styles.accordionSub} numberOfLines={1}>
                      {isId ? 'Terdeteksi' : 'Detected'}{' '}
                      {DateFormatters.timeAgo(hs.acquisitionTime, isId)}
                    </Text>
                  </View>
                  <StatusBadge
                    label={`${isId ? 'Yakin' : 'Confidence'}: ${getHotspotConfidenceLabel(hs.confidence, isId)}`}
                    color={confColor}
                    showDot={false}
                  />
                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={AppColors.secondaryText}
                  />
                </View>

                {expanded && (
                  <AnimatedExpandSection style={styles.expandedBody}>
                    <Text style={styles.techHeading}>{isId ? 'Detail teknis' : 'Technical details'}</Text>
                    <View style={styles.expandedGrid}>
                      <DetailCell
                        label={strings.coordinates}
                        value={GeoUtils.formatCoordinate(hs.latitude, hs.longitude)}
                      />
                      <DetailCell
                        label={isId ? 'Daya radiasi api (FRP)' : 'Fire radiative power (FRP)'}
                        value={`${hs.frp.toFixed(1)} MW`}
                      />
                    </View>
                    <View style={styles.expandedGrid}>
                      <DetailCell
                        label={isId ? 'Satelit' : 'Satellite'}
                        value={`${hs.satellite} • ${hs.instrument}`}
                      />
                      <DetailCell
                        label={isId ? 'Suhu piksel' : 'Pixel brightness'}
                        value={`${hs.brightness.toFixed(1)} K`}
                      />
                    </View>

                    <View style={styles.expandedNote}>
                      <Ionicons name="information-circle-outline" size={16} color={AppColors.amberGold} />
                      <Text style={styles.expandedNoteText}>{strings.satelliteDisclaimer}</Text>
                    </View>

                    <TouchableOpacity
                      style={styles.expandedActionBtn}
                      onPress={() => setCurrentTab(1)}
                      accessibilityRole="button"
                    >
                      <Ionicons name="navigate-outline" size={16} color={AppColors.primaryText} />
                      <Text style={styles.expandedActionText}>
                        {isId ? 'Lihat di peta' : 'View on map'}
                      </Text>
                    </TouchableOpacity>
                  </AnimatedExpandSection>
                )}
              </TactilePressable>
            );
          })}
        </View>
      )}
    </EditorialCard>
  );

  // 4. Saran lain (saran utama sudah tampil di kartu status).
  const otherAdvice = recommendations.filter((r) => r.id !== primaryRecommendation.id);
  const advicePanel =
    otherAdvice.length === 0 ? null : (
      <EditorialCard padding={18}>
        <Text style={[styles.panelTitle, styles.adviceHeading]} accessibilityRole="header">
          {isId ? 'Saran keselamatan' : 'Safety advice'}
        </Text>
        <View style={styles.adviceList}>
          {otherAdvice.map((rec) => {
            const c = getRecommendationPriorityColor(rec.priority);
            return (
              <View key={rec.id} style={styles.adviceItem}>
                <View style={[styles.adviceDot, { backgroundColor: c }]} />
                <View style={styles.flex1}>
                  <View style={styles.adviceHeader}>
                    <Text style={styles.adviceTitle}>{rec.title}</Text>
                    {rec.priority === 'high' && (
                      <StatusBadge
                        label={getRecommendationPriorityLabel(rec.priority, isId)}
                        color={c}
                        showDot={false}
                      />
                    )}
                  </View>
                  <Text style={styles.adviceDesc}>{rec.description}</Text>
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
          <View style={styles.header}>
            <Text style={AppTypography.pageTitle} accessibilityRole="header">
              {isId ? 'Kondisi di sekitar Anda' : 'Conditions near you'}
            </Text>
          </View>

          {isWide ? (
            <View style={styles.desktopGrid}>
              <View style={styles.desktopLeftCol}>
                {statusPanel}
                <View style={styles.gap16} />
                {conditionsPanel}
              </View>
              <View style={styles.desktopRightCol}>
                {hotspotPanel}
                {advicePanel && <View style={styles.gap16} />}
                {advicePanel}
              </View>
            </View>
          ) : (
            <View>
              {statusPanel}
              <View style={styles.gap14} />
              {conditionsPanel}
              <View style={styles.gap14} />
              {hotspotPanel}
              {advicePanel && <View style={styles.gap14} />}
              {advicePanel}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const ConditionRow: React.FC<{
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  label: string;
  value: string;
  note?: string;
  last?: boolean;
  onPress?: () => void;
}> = ({ icon, color, label, value, note, last, onPress }) => {
  const inner = (
    <>
      <Ionicons name={icon} size={22} color={color} />
      <View style={styles.flex1}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
        {note ? <Text style={styles.rowNote}>{note}</Text> : null}
      </View>
      {onPress ? (
        <Ionicons name="chevron-forward" size={16} color={AppColors.secondaryText} />
      ) : null}
    </>
  );
  const rowStyle = [styles.conditionRow, !last && styles.conditionRowDivider];
  if (onPress) {
    return (
      <TouchableOpacity
        style={rowStyle}
        onPress={onPress}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
      >
        {inner}
      </TouchableOpacity>
    );
  }
  return <View style={rowStyle}>{inner}</View>;
};

const DetailCell: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.expandedCol}>
    <Text style={styles.expandedLabel}>{label}</Text>
    <Text style={styles.expandedVal}>{value}</Text>
  </View>
);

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
  flex1: {
    flex: 1,
    minWidth: 0,
  },
  header: {
    marginBottom: 16,
  },
  desktopGrid: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'flex-start',
  },
  desktopLeftCol: {
    flex: 1.1,
  },
  desktopRightCol: {
    flex: 1,
  },
  gap14: {
    height: 14,
  },
  gap16: {
    height: 16,
  },

  // Status utama
  locationLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusWord: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  heroLoading: {
    marginTop: 18,
    marginBottom: 6,
    gap: 12,
  },
  summaryText: {
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
    color: AppColors.primaryText,
  },
  actionBox: {
    marginTop: 16,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionTextCol: {
    flex: 1,
    minWidth: 0,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  actionDesc: {
    marginTop: 3,
    fontSize: 13,
    lineHeight: 19,
    color: AppColors.secondaryText,
  },
  freshness: {
    marginTop: 16,
    fontSize: 12,
    lineHeight: 17,
    color: AppColors.secondaryText,
  },

  // Kondisi saat ini
  conditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 64,
  },
  conditionRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: AppColors.hairlineBorder,
  },
  rowLabel: {
    fontSize: 12.5,
    color: AppColors.secondaryText,
  },
  rowValue: {
    marginTop: 2,
    fontSize: 16,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  rowNote: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    color: AppColors.secondaryText,
  },

  // Panel umum
  panelHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  panelTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  panelSub: {
    marginTop: 3,
    fontSize: 12,
    color: AppColors.secondaryText,
  },
  ghostPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorderStrong,
    borderRadius: 999,
    paddingHorizontal: 14,
  },
  ghostPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  listLoader: {
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFeedBox: {
    paddingVertical: 24,
    alignItems: 'center',
  },

  // Titik api
  accordionList: {
    gap: 10,
  },
  accordionCard: {
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    padding: 14,
  },
  accordionCardExpanded: {
    borderColor: AppColors.hairlineBorderStrong,
  },
  accordionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  accordionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  accordionSub: {
    marginTop: 2,
    fontSize: 12,
    color: AppColors.secondaryText,
  },
  expandedBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
    gap: 12,
  },
  techHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: AppColors.secondaryText,
  },
  expandedGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  expandedCol: {
    flex: 1,
    minWidth: 0,
  },
  expandedLabel: {
    fontSize: 12,
    color: AppColors.secondaryText,
  },
  expandedVal: {
    marginTop: 2,
    fontSize: 13,
    color: AppColors.primaryText,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  expandedNote: {
    backgroundColor: withAlpha(AppColors.amberGold, 0.09),
    borderWidth: 1,
    borderColor: withAlpha(AppColors.amberGold, 0.24),
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  expandedNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: AppColors.secondaryText,
  },
  expandedActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorderStrong,
    borderRadius: 10,
  },
  expandedActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.primaryText,
  },

  // Saran
  adviceHeading: {
    marginBottom: 12,
  },
  adviceList: {
    gap: 10,
  },
  adviceItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
  },
  adviceDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 7,
  },
  adviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  adviceTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  adviceDesc: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    color: AppColors.secondaryText,
  },
});
