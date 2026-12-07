import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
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
  getAqiCategoryIconName,
  getAqiCategoryLabel,
  getAqiShortHealthAdvice,
} from '../../air_quality/data/airQualityModel';
import { getHotspotConfidenceLabel, HotspotConfidence } from '../../hotspots/data/hotspotModel';
import { formatLocationDisplayName } from '../../profile/data/locationPreset';
import {
  getRecommendationPriorityColor,
  getRecommendationPriorityLabel,
} from '../../recommendations/domain/recommendationModel';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { StatusBadge } from '../../shared/widgets/StatusBadge';
import {
  getWeatherDescription,
  getWindDirectionLabel,
} from '../../weather/data/weatherModel';

function estimateRainProbability(weatherCode: number | undefined, humidity: number): number {
  if (weatherCode !== undefined) {
    if (weatherCode >= 80) return 85;
    if (weatherCode >= 60) return 75;
    if (weatherCode >= 50) return 55;
    if (weatherCode >= 40) return 25;
  }
  if (humidity >= 90) return 35;
  if (humidity >= 80) return 20;
  return 10;
}

export const HomeScreen: React.FC = () => {
  const {
    locale,
    strings,
    selectedLocation,
    alertRadiusKm,
    airQuality,
    airQualityLoading,
    airQualityError,
    hotspots,
    hotspotsLoading,
    hotspotsError,
    weather,
    weatherLoading,
    recommendations,
    refreshAll,
    setCurrentTab,
    lastUpdatedAt,
  } = useFireguard();

  const [refreshing, setRefreshing] = useState(false);
  const { width } = useWindowDimensions();
  const isWide = width >= 860;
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
    const highestFrp = withinRadius.reduce(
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

    const aqiVal = airQuality?.usAqi ?? 0;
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
          ? AppColors.amber
          : AppColors.emerald;

    const riskLabel =
      riskLevel === 'high'
        ? isId
          ? 'RISIKO TINGGI'
          : 'HIGH RISK'
        : riskLevel === 'moderate'
          ? isId
            ? 'WASPADA'
            : 'MODERATE RISK'
          : isId
            ? 'AMAN'
            : 'LOW RISK';

    return {
      withinRadiusCount: withinRadius.length,
      totalNationalCount: hotspots.length,
      highestFrp,
      topConfidence,
      nearestKm: hotspots[0]?.distanceKm,
      riskColor,
      riskLabel,
    };
  }, [hotspots, alertRadiusKm, airQuality, isId]);

  const heroRiskCard = (
    <EditorialCard
      padding={0}
      borderColor={withAlpha(telemetry.riskColor, 0.35)}
      onPress={() => setCurrentTab(1)}
    >
      <View style={[styles.heroAccentStrip, { backgroundColor: telemetry.riskColor }]} />
      <View style={styles.heroBody}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.heroTitleCol}>
            <Text style={AppTypography.microLabel}>
              {isId ? 'STATUS RISIKO KEBAKARAN' : 'FIRE RISK TELEMETRY'}
            </Text>
            <Text style={styles.heroLocationSub} numberOfLines={1}>
              {formatLocationDisplayName(selectedLocation)} •{' '}
              {GeoUtils.formatCoordinate(selectedLocation.latitude, selectedLocation.longitude)}
            </Text>
          </View>
          <StatusBadge label={telemetry.riskLabel} color={telemetry.riskColor} />
        </View>

        {hotspotsLoading && hotspots.length === 0 ? (
          <View style={styles.loadingBoxSmall}>
            <ActivityIndicator color={AppColors.emberVermilion} />
          </View>
        ) : hotspotsError && hotspots.length === 0 ? (
          <Text style={[AppTypography.bodyMedium, { marginTop: 12 }]}>
            {isId ? 'Gagal memuat telemetri titik panas:' : 'Hotspot telemetry error:'}{' '}
            {hotspotsError}
          </Text>
        ) : (
          isWide ? (
            <View style={styles.heroMetricsGrid}>
              <View style={styles.heroMetricItem}>
                <Text style={AppTypography.microLabel}>
                  {isId ? `TITIK (${Math.round(alertRadiusKm)} KM)` : `HOTSPOTS (${Math.round(alertRadiusKm)} KM)`}
                </Text>
                <Text style={[styles.heroMetricVal, { color: telemetry.riskColor }]}>
                  {telemetry.withinRadiusCount}
                </Text>
                <Text style={styles.heroMetricHint}>
                  {isId
                    ? `${telemetry.totalNationalCount} se-Indonesia`
                    : `${telemetry.totalNationalCount} national`}
                </Text>
              </View>

              <View style={styles.heroMetricDivider} />

              <View style={styles.heroMetricItem}>
                <Text style={AppTypography.microLabel}>
                  {isId ? 'FRP PUNCAK' : 'PEAK FRP'}
                </Text>
                <Text style={styles.heroMetricVal}>
                  {telemetry.highestFrp.toFixed(1)}
                  <Text style={styles.heroMetricUnit}> MW</Text>
                </Text>
                <Text style={styles.heroMetricHint}>
                  {telemetry.nearestKm !== undefined
                    ? strings.nearestHotspot(telemetry.nearestKm.toFixed(1))
                    : strings.noHotspotsNearby}
                </Text>
              </View>

              <View style={styles.heroMetricDivider} />

              <View style={styles.heroMetricItem}>
                <Text style={AppTypography.microLabel}>
                  {isId ? 'KEPERCAYAAN' : 'CONFIDENCE'}
                </Text>
                <Text style={styles.heroMetricValSmall} numberOfLines={1}>
                  {telemetry.topConfidence
                    ? getHotspotConfidenceLabel(telemetry.topConfidence, isId)
                    : isId
                      ? 'Nihil'
                      : 'Clear'}
                </Text>
                <Text style={styles.heroMetricHint}>NASA FIRMS</Text>
              </View>
            </View>
          ) : (
            <View style={styles.heroMobileMetrics}>
              <View style={styles.heroMetricsGrid}>
                <View style={styles.heroMetricItem}>
                  <Text style={AppTypography.microLabel}>
                    {isId ? `TITIK (${Math.round(alertRadiusKm)} KM)` : `HOTSPOTS (${Math.round(alertRadiusKm)} KM)`}
                  </Text>
                  <Text style={[styles.heroMetricVal, { color: telemetry.riskColor }]}>
                    {telemetry.withinRadiusCount}
                  </Text>
                  <Text style={styles.heroMetricHint}>
                    {isId
                      ? `${telemetry.totalNationalCount} se-Indonesia`
                      : `${telemetry.totalNationalCount} national`}
                  </Text>
                </View>

                <View style={styles.heroMetricDivider} />

                <View style={styles.heroMetricItem}>
                  <Text style={AppTypography.microLabel}>
                    {isId ? 'FRP PUNCAK' : 'PEAK FRP'}
                  </Text>
                  <Text style={styles.heroMetricVal}>
                    {telemetry.highestFrp.toFixed(1)}
                    <Text style={styles.heroMetricUnit}> MW</Text>
                  </Text>
                  <Text style={styles.heroMetricHint}>
                    {telemetry.nearestKm !== undefined
                      ? strings.nearestHotspot(telemetry.nearestKm.toFixed(1))
                      : strings.noHotspotsNearby}
                  </Text>
                </View>
              </View>

              <View style={styles.heroMobileConfStrip}>
                <Text style={AppTypography.microLabel}>
                  {isId ? 'KEPERCAYAAN TERTINGGI' : 'TOP CONFIDENCE'}
                </Text>
                <Text style={styles.heroMobileConfVal}>
                  {telemetry.topConfidence
                    ? getHotspotConfidenceLabel(telemetry.topConfidence, isId)
                    : isId
                      ? 'Nihil'
                      : 'Clear'}{' '}
                  • NASA FIRMS
                </Text>
              </View>
            </View>
          )
        )}

        <View style={styles.heroFooter}>
          <Text style={styles.heroUpdatedText}>
            {strings.updatedLabel} {DateFormatters.timeAgo(lastUpdatedAt, isId)}
          </Text>
          <View style={styles.heroCta}>
            <Text style={styles.heroCtaText}>{strings.exploreFullMap}</Text>
            <Ionicons name="arrow-forward" size={13} color={AppColors.skyCyan} />
          </View>
        </View>
      </View>
    </EditorialCard>
  );

  const weatherBentoGrid = (
    <EditorialCard padding={16}>
      <View style={styles.cardHeaderRow}>
        <Text style={AppTypography.microLabel}>
          {isId ? 'TELEMETRI CUACA 2X2' : 'WEATHER TELEMETRY'}
        </Text>
        {weather && (
          <Text style={styles.weatherConditionTag}>
            {getWeatherDescription(weather.weatherCode, isId)}
          </Text>
        )}
      </View>

      {weatherLoading && !weather ? (
        <View style={styles.loadingBoxSmall}>
          <ActivityIndicator color={AppColors.skyCyan} />
        </View>
      ) : weather ? (
        <View style={styles.weatherGrid}>
          <View style={styles.weatherCell}>
            <View style={styles.weatherCellTop}>
              <Ionicons name="thermometer-outline" size={14} color={AppColors.amber} />
              <Text style={AppTypography.microLabel}>
                {isId ? 'SUHU' : 'TEMP'}
              </Text>
            </View>
            <Text style={styles.weatherCellVal}>{weather.temperature.toFixed(1)}°C</Text>
          </View>

          <View style={styles.weatherCell}>
            <View style={styles.weatherCellTop}>
              <Ionicons name="water-outline" size={14} color={AppColors.skyCyan} />
              <Text style={AppTypography.microLabel}>
                {isId ? 'KELEMBAPAN' : 'HUMIDITY'}
              </Text>
            </View>
            <Text style={styles.weatherCellVal}>{weather.relativeHumidity}%</Text>
          </View>

          <View style={styles.weatherCell}>
            <View style={styles.weatherCellTop}>
              <Ionicons name="navigate-outline" size={14} color={AppColors.emerald} />
              <Text style={AppTypography.microLabel}>
                {isId ? 'ANGIN' : 'WIND'}
              </Text>
            </View>
            <Text style={styles.weatherCellVal}>
              {weather.windSpeed.toFixed(0)}{' '}
              <Text style={styles.weatherCellUnit}>
                km/h {getWindDirectionLabel(weather.windDirection, isId)}
              </Text>
            </Text>
          </View>

          <View style={styles.weatherCell}>
            <View style={styles.weatherCellTop}>
              <Ionicons name="rainy-outline" size={14} color={AppColors.skyCyan} />
              <Text style={AppTypography.microLabel}>
                {isId ? 'PELUANG HUJAN' : 'RAIN PROB'}
              </Text>
            </View>
            <Text style={styles.weatherCellVal}>
              {estimateRainProbability(weather.weatherCode, weather.relativeHumidity)}%
            </Text>
          </View>
        </View>
      ) : null}
    </EditorialCard>
  );

  const airQualityBentoCard =
    airQualityLoading && !airQuality ? (
      <EditorialCard padding={16}>
        <View style={styles.loadingBoxSmall}>
          <ActivityIndicator color={AppColors.skyCyan} />
        </View>
      </EditorialCard>
    ) : airQualityError && !airQuality ? (
      <EditorialCard padding={16}>
        <Text style={AppTypography.bodyMedium}>
          {isId ? 'Gagal memuat AQI:' : 'Unable to load AQI:'} {airQualityError}
        </Text>
      </EditorialCard>
    ) : airQuality ? (
      <EditorialCard padding={16} onPress={() => setCurrentTab(2)}>
        <View style={styles.cardHeaderRow}>
          <Text style={AppTypography.microLabel}>{strings.airQualityIndexTitle}</Text>
          <StatusBadge
            label={getAqiCategoryLabel(airQuality.usAqi, isId)}
            color={getAqiCategoryColor(airQuality.usAqi)}
            iconName={getAqiCategoryIconName(airQuality.usAqi)}
          />
        </View>

        <View style={styles.aqiRow}>
          <View style={styles.aqiLeft}>
            <Text style={AppTypography.metricHero}>{airQuality.usAqi}</Text>
            <Text style={styles.aqiUnit}>US AQI</Text>
          </View>
          <View style={styles.aqiRight}>
            <Text style={styles.pm25Val}>PM2.5 {airQuality.pm2_5.toFixed(1)} µg/m³</Text>
            <Text style={AppTypography.bodySmall}>{strings.modelEcwmF}</Text>
          </View>
        </View>

        <Text style={styles.aqiAdvice} numberOfLines={2}>
          {getAqiShortHealthAdvice(airQuality.usAqi, isId)}
        </Text>
      </EditorialCard>
    ) : null;

  const recommendationsSection = (
    <View style={styles.recSection}>
      <View style={styles.sectionHeaderRow}>
        <Text style={AppTypography.microLabel}>{strings.safetyRecommendationTitle}</Text>
        <TouchableOpacity onPress={() => setCurrentTab(2)}>
          <Text style={styles.sectionAction}>
            {isId ? 'Lihat Detail' : 'Details'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.recList}>
        {recommendations.map((rec) => {
          const pColor = getRecommendationPriorityColor(rec.priority);
          return (
            <EditorialCard key={rec.id} padding={14}>
              <View style={styles.recRow}>
                <View
                  style={[
                    styles.recCheckIcon,
                    {
                      backgroundColor: withAlpha(pColor, 0.12),
                      borderColor: withAlpha(pColor, 0.3),
                    },
                  ]}
                >
                  <Ionicons
                    name={rec.iconName as React.ComponentProps<typeof Ionicons>['name']}
                    size={16}
                    color={pColor}
                  />
                </View>
                <View style={styles.recContent}>
                  <View style={styles.recHeader}>
                    <Text style={styles.recTitle} numberOfLines={2}>
                      {rec.title}
                    </Text>
                    <StatusBadge
                      label={getRecommendationPriorityLabel(rec.priority, isId)}
                      color={pColor}
                      showDot={false}
                    />
                  </View>
                  <Text style={[AppTypography.bodySmall, styles.recDesc]}>
                    {rec.description}
                  </Text>
                </View>
              </View>
            </EditorialCard>
          );
        })}
      </View>
    </View>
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
            tintColor={AppColors.emberVermilion}
            colors={[AppColors.emberVermilion]}
          />
        }
      >
        <View style={styles.containerMax}>
          {isWide ? (
            <View style={styles.bentoWrap}>
              {heroRiskCard}
              <View style={styles.gap16} />
              <View style={styles.bentoRow}>
                <View style={styles.bentoCol}>{weatherBentoGrid}</View>
                <View style={styles.bentoCol}>{airQualityBentoCard}</View>
              </View>
              <View style={styles.gap16} />
              {recommendationsSection}
            </View>
          ) : (
            <View style={styles.bentoWrap}>
              {heroRiskCard}
              <View style={styles.gap12} />
              {weatherBentoGrid}
              <View style={styles.gap12} />
              {airQualityBentoCard}
              <View style={styles.gap16} />
              {recommendationsSection}
            </View>
          )}

          <View style={styles.disclaimerBar}>
            <Ionicons name="shield-checkmark-outline" size={14} color={AppColors.tertiaryText} />
            <Text style={styles.disclaimerText}>{strings.satelliteDisclaimer}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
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
    maxWidth: 1080,
    alignSelf: 'center',
  },
  bentoWrap: {
    width: '100%',
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'stretch',
  },
  bentoCol: {
    flex: 1,
  },
  gap12: {
    height: 12,
  },
  gap16: {
    height: 16,
  },
  loadingBoxSmall: {
    height: 76,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  heroAccentStrip: {
    height: 3,
    width: '100%',
  },
  heroBody: {
    padding: 16,
  },
  heroTitleCol: {
    flex: 1,
    minWidth: 0,
  },
  heroLocationSub: {
    marginTop: 4,
    fontSize: 12,
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  heroMetricsGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
  },
  heroMobileMetrics: {
    width: '100%',
  },
  heroMobileConfStrip: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  heroMobileConfVal: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  heroMetricItem: {
    flex: 1,
  },
  heroMetricDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: AppColors.hairlineBorder,
    marginHorizontal: 12,
  },
  heroMetricVal: {
    marginTop: 6,
    fontSize: 26,
    fontWeight: '800',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.6,
  },
  heroMetricValSmall: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  heroMetricUnit: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  heroMetricHint: {
    marginTop: 3,
    fontSize: 11,
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  heroFooter: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroUpdatedText: {
    fontSize: 11,
    color: AppColors.tertiaryText,
    fontVariant: ['tabular-nums'],
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heroCtaText: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.skyCyan,
  },
  weatherConditionTag: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  weatherGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
    marginTop: 12,
  },
  weatherCell: {
    width: '48.5%',
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 10,
    padding: 12,
  },
  weatherCellTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  weatherCellVal: {
    marginTop: 8,
    fontSize: 20,
    fontWeight: '700',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  weatherCellUnit: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  aqiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 12,
  },
  aqiLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  aqiUnit: {
    fontSize: 11,
    fontWeight: '700',
    color: AppColors.secondaryText,
    letterSpacing: 0.8,
  },
  aqiRight: {
    alignItems: 'flex-end',
  },
  pm25Val: {
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
    marginBottom: 2,
  },
  aqiAdvice: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
    fontSize: 12,
    color: AppColors.secondaryText,
    lineHeight: 17,
  },
  recSection: {
    width: '100%',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionAction: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.skyCyan,
  },
  recList: {
    gap: 8,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  recCheckIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  recContent: {
    flex: 1,
  },
  recHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  recTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: AppColors.primaryText,
    lineHeight: 18,
  },
  recDesc: {
    marginTop: 4,
    lineHeight: 17,
  },
  disclaimerBar: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 11,
    color: AppColors.tertiaryText,
    lineHeight: 16,
  },
});
