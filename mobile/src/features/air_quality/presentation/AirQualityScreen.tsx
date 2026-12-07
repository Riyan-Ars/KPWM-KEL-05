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
      {/* AppBar */}
      <View style={styles.appBar}>
        <View style={styles.containerMaxRow}>
          <View>
            <Text style={styles.appBarTitle}>{strings.aqiScreenTitle}</Text>
            <Text style={styles.appBarSubtitle}>{formatLocationDisplayName(selectedLocation)}</Text>
          </View>
          <TouchableOpacity onPress={refreshAirQuality} hitSlop={8}>
            <Ionicons name="refresh" size={20} color={AppColors.pureWhite} />
          </TouchableOpacity>
        </View>
      </View>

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

            {/* Hero AQI Card */}
            <EditorialCard padding={20}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionUpper}>{strings.aqiCurrentIndexUpper}</Text>
                <StatusBadge
                  label={getAqiCategoryLabel(airQuality.usAqi, isId)}
                  color={getAqiCategoryColor(airQuality.usAqi)}
                  iconName={getAqiCategoryIconName(airQuality.usAqi)}
                />
              </View>

              <View style={styles.heroScoreRow}>
                <Text style={styles.heroScore}>{airQuality.usAqi}</Text>
                <View style={styles.heroMeta}>
                  <Text style={styles.indexSub}>{strings.aqiIndexScale}</Text>
                  {airQuality.europeanAqi !== undefined && (
                    <Text style={AppTypography.bodySmall}>
                      EAQI: {airQuality.europeanAqi} ({isId ? 'Standar Eropa' : 'European standard'})
                    </Text>
                  )}
                </View>
              </View>

              <View style={styles.divider} />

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
    backgroundColor: AppColors.warmOffWhite,
  },
  appBar: {
    backgroundColor: AppColors.barBg,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  containerMax: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
  },
  containerMaxRow: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appBarTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: AppColors.pureWhite,
  },
  appBarSubtitle: {
    fontSize: 11,
    color: '#A9B8C6',
    marginTop: 2,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  scrollContent: {
    padding: 18,
  },
  gap16: {
    height: 16,
  },
  standardCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C2530',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2A3441',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  standardText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: AppColors.primaryForest,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  sectionUpper: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.8,
    color: AppColors.secondaryText,
  },
  heroScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  heroScore: {
    fontSize: 58,
    fontWeight: '800',
    color: AppColors.primaryText,
    letterSpacing: -1.5,
  },
  heroMeta: {
    marginLeft: 14,
  },
  indexSub: {
    fontSize: 11,
    fontWeight: '600',
    color: AppColors.secondaryText,
    marginBottom: 2,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.dividerColor,
    marginVertical: 14,
  },
  adviceText: {
    fontSize: 14,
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
    fontSize: 11,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  pollutantValue: {
    marginTop: 2,
    fontSize: 15,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  pollutantSub: {
    marginTop: 2,
    fontSize: 9.5,
    color: '#7C8896',
  },
  recCardGap: {
    marginBottom: 10,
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
    backgroundColor: '#1A222C',
    borderRadius: 8,
    padding: 14,
  },
  transparencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  transparencyTitle: {
    color: AppColors.primaryForest,
    fontSize: 10,
  },
  transparencyBody: {
    fontSize: 11,
    color: '#A9B4C0',
    lineHeight: 16,
  },
});
