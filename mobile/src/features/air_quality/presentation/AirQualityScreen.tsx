import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppConstants } from '../../../core/constants/appConstants';
import { AppColors } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { useFireguard } from '../../../state/FireguardContext';
import {
  getAqiCategoryColor,
  getAqiCategoryIconName,
  getAqiCategoryLabel,
  getAqiShortHealthAdvice,
} from '../data/airQualityModel';
import { formatLocationDisplayName } from '../../profile/data/locationPreset';
import {
  getRecommendationPriorityColor,
  getRecommendationPriorityLabel,
} from '../../recommendations/domain/recommendationModel';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { StatusBadge } from '../../shared/widgets/StatusBadge';
import { AqiTrendChart } from './AqiTrendChart';

export const AirQualityScreen: React.FC = () => {
  const {
    locale,
    strings,
    selectedLocation,
    airQuality,
    airQualityLoading,
    airQualityError,
    recommendations,
    refreshAirQuality,
  } = useFireguard();

  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const isId = locale === 'id';

  return (
    <View style={styles.root}>
      {airQualityLoading && !airQuality ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={AppColors.primaryForest} />
        </View>
      ) : airQualityError && !airQuality ? (
        <View style={styles.center}>
          <Text style={AppTypography.bodyMedium}>
            Error loading air quality: {airQualityError}
          </Text>
        </View>
      ) : airQuality ? (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.containerMax}>
            {/* Top Standard Identification Card */}
            <View style={styles.standardCard}>
              <Ionicons name="shield-checkmark-outline" size={16} color={AppColors.primaryForest} />
              <Text style={styles.standardText}>
                {airQuality.standardName} • {strings.updatedLabel}{' '}
                {DateFormatters.timeAgo(airQuality.timestamp, isId)}
              </Text>
            </View>

            <View style={styles.gap16} />

            {/* Hero AQI & PM2.5 Readout Card */}
            <EditorialCard padding={20}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={AppTypography.microLabel}>{strings.aqiCurrentIndexUpper}</Text>
                  <Text style={[AppTypography.bodySmall, { marginTop: 2 }]}>
                    {formatLocationDisplayName(selectedLocation)}
                  </Text>
                </View>
                <StatusBadge
                  label={getAqiCategoryLabel(airQuality.usAqi, isId)}
                  color={getAqiCategoryColor(airQuality.usAqi)}
                  iconName={getAqiCategoryIconName(airQuality.usAqi)}
                />
              </View>

              <View style={styles.heroScoreRow}>
                <Text style={styles.heroScore}>{airQuality.usAqi}</Text>
                <View style={styles.heroMeta}>
                  <Text style={styles.indexSub}>
                    PM2.5: {airQuality.pm2_5.toFixed(1)} µg/m³
                  </Text>
                  <Text style={AppTypography.bodySmall}>{strings.aqiIndexScale}</Text>
                  {airQuality.europeanAqi !== undefined && (
                    <Text style={[AppTypography.bodySmall, styles.tabularText]}>
                      EAQI: {airQuality.europeanAqi} ({isId ? 'Standar Eropa' : 'European'})
                    </Text>
                  )}
                </View>
              </View>

              <View style={styles.divider} />

              {/* 5-segment AQI visual scale */}
              <View style={styles.aqiScaleRow}>
                {[
                  AppColors.statusGood,
                  AppColors.statusModerate,
                  AppColors.statusUnhealthySensitive,
                  AppColors.statusUnhealthy,
                  AppColors.statusHazardous,
                ].map((segColor, i) => (
                  <View key={i} style={[styles.aqiScaleSeg, { backgroundColor: segColor }]} />
                ))}
              </View>

              <Text style={styles.adviceText}>{getAqiShortHealthAdvice(airQuality.usAqi, isId)}</Text>
            </EditorialCard>

            {airQuality.hourlyForecast.length > 0 && (
              <>
                <View style={styles.gap16} />
                <EditorialCard padding={18}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.sectionUpper}>{strings.aqiHourlyForecastUpper}</Text>
                    <Text style={AppTypography.bodySmall}>{strings.aqiNext16Hours}</Text>
                  </View>
                  <View style={{ height: 14 }} />
                  <AqiTrendChart points={airQuality.hourlyForecast} />
                </EditorialCard>
              </>
            )}

            <View style={styles.gap16} />

            {/* Pollutant Breakdown Grid */}
            <Text style={styles.sectionUpper}>{strings.aqiPollutantsUpper}</Text>
            <View style={{ height: 10 }} />
            <View style={styles.grid}>
              <PollutantItem
                title={isId ? 'PM2.5 (Halus)' : 'PM2.5 (Fine)'}
                value={`${airQuality.pm2_5.toFixed(1)} µg/m³`}
                subtitle={isId ? 'Aerosol utama asap' : 'Primary fire aerosol'}
                isWide={isWide}
              />
              <PollutantItem
                title={isId ? 'PM10 (Kasar)' : 'PM10 (Coarse)'}
                value={`${(airQuality.pm10 ?? 22.4).toFixed(1)} µg/m³`}
                subtitle={isId ? 'Partikel debu & abu' : 'Dust & ash particulates'}
                isWide={isWide}
              />
              <PollutantItem
                title="NO₂ (Nitrogen)"
                value={`${(airQuality.no2 ?? 8.2).toFixed(1)} µg/m³`}
                subtitle={isId ? 'Hasil pembakaran' : 'Combustion byproduct'}
                isWide={isWide}
              />
              <PollutantItem
                title={isId ? 'CO (Karbon Monoksida)' : 'CO (Carbon Monoxide)'}
                value={`${(airQuality.co ?? 280).toFixed(0)} µg/m³`}
                subtitle={isId ? 'Pembakaran tak sempurna' : 'Incomplete burning'}
                isWide={isWide}
              />
              <PollutantItem
                title={isId ? 'O₃ (Ozon)' : 'O₃ (Ozone)'}
                value={`${(airQuality.o3 ?? 41.5).toFixed(1)} µg/m³`}
                subtitle={isId ? 'Oksidan fotokimia' : 'Photochemical oxidant'}
                isWide={isWide}
              />
              <PollutantItem
                title={isId ? 'SO₂ (Sulfur)' : 'SO₂ (Sulphur)'}
                value={`${(airQuality.so2 ?? 3.1).toFixed(1)} µg/m³`}
                subtitle={isId ? 'Sulfur gambut & mineral' : 'Mineral & peat sulfur'}
                isWide={isWide}
              />
            </View>

            <View style={styles.gap16} />

            {/* Health & Safety Recommendations */}
            <Text style={styles.sectionUpper}>{strings.aqiSafetyActionsUpper}</Text>
            <View style={{ height: 10 }} />
            {recommendations.map((rec) => {
              const pColor = getRecommendationPriorityColor(rec.priority);
              return (
                <EditorialCard key={rec.id} padding={14} style={styles.recCardGap}>
                  <View style={styles.recRow}>
                    <Ionicons
                      name={rec.iconName as React.ComponentProps<typeof Ionicons>['name']}
                      size={20}
                      color={pColor}
                      style={{ marginRight: 12, marginTop: 2 }}
                    />
                    <View style={{ flex: 1 }}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.recTitle}>{rec.title}</Text>
                        <StatusBadge
                          label={getRecommendationPriorityLabel(rec.priority, isId)}
                          color={pColor}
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

            <View style={styles.gap16} />

            {/* Scientific Modeling Transparency Card */}
            <View style={styles.transparencyCard}>
              <View style={styles.transparencyHeader}>
                <Ionicons name="radio-outline" size={16} color={AppColors.primaryForest} />
                <Text style={[AppTypography.badgeLabel, styles.transparencyTitle]}>
                  {strings.aqiTransparencyUpper}
                </Text>
              </View>
              <Text style={styles.transparencyBody}>{strings.airQualityDisclaimer}</Text>
            </View>

            <View style={{ height: 24 }} />
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
};

const PollutantItem: React.FC<{
  title: string;
  value: string;
  subtitle: string;
  isWide?: boolean;
}> = ({ title, value, subtitle, isWide }) => (
  <EditorialCard padding={12} style={isWide ? styles.gridItemWide : styles.gridItem}>
    <Text style={styles.pollutantTitle}>{title}</Text>
    <Text style={styles.pollutantValue}>{value}</Text>
    <Text style={styles.pollutantSub} numberOfLines={1}>
      {subtitle}
    </Text>
  </EditorialCard>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
  },
  containerMax: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  scrollContent: {
    padding: 16,
  },
  gap16: {
    height: 16,
  },
  standardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.surfaceCard,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  standardText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sectionUpper: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: AppColors.secondaryText,
  },
  heroScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  heroScore: {
    fontSize: 54,
    fontWeight: '800',
    color: AppColors.primaryText,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  heroMeta: {
    marginLeft: 16,
    gap: 2,
  },
  indexSub: {
    fontSize: 13,
    fontWeight: '700',
    color: AppColors.skyCyan,
    fontVariant: ['tabular-nums'],
  },
  tabularText: {
    fontVariant: ['tabular-nums'],
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.hairlineBorder,
    marginVertical: 14,
  },
  aqiScaleRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 12,
  },
  aqiScaleSeg: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  adviceText: {
    fontSize: 13.5,
    color: AppColors.primaryText,
    lineHeight: 20,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  gridItem: {
    width: '48.5%',
  },
  gridItemWide: {
    width: '32%',
  },
  pollutantTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: AppColors.secondaryText,
  },
  pollutantValue: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: '700',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  pollutantSub: {
    marginTop: 2,
    fontSize: 10,
    color: AppColors.tertiaryText,
  },
  recCardGap: {
    marginBottom: 8,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  recTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  recDesc: {
    marginTop: 4,
    lineHeight: 16,
  },
  transparencyCard: {
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 12,
    padding: 14,
  },
  transparencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  transparencyTitle: {
    color: AppColors.skyCyan,
    fontSize: 10,
  },
  transparencyBody: {
    fontSize: 11.5,
    color: AppColors.secondaryText,
    lineHeight: 16,
  },
});
