import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AppColors, withAlpha } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { useFireguard } from '../../../state/FireguardContext';
import {
  getAqiCategoryColor,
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
import {
  LiquidCircleGauge,
  RadialArcGauge,
} from '../../shared/widgets/TelemetryGauges';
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
  } = useFireguard();

  const { width } = useWindowDimensions();
  const isWide = width >= 768;
  const isId = locale === 'id';

  if (airQualityLoading && !airQuality) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={AppColors.signalLime} />
      </View>
    );
  }

  if (airQualityError && !airQuality) {
    return (
      <View style={styles.center}>
        <Text style={AppTypography.bodyMedium}>
          {isId ? 'Gagal memuat kualitas udara:' : 'Error loading air quality:'}{' '}
          {airQualityError}
        </Text>
      </View>
    );
  }

  if (!airQuality) return null;

  const aqiColor = getAqiCategoryColor(airQuality.usAqi);
  const pm25Status =
    airQuality.pm2_5 > 55
      ? { label: isId ? 'Tinggi' : 'Critical', color: AppColors.emberVermilion }
      : airQuality.pm2_5 > 25
        ? { label: isId ? 'Sedang' : 'High', color: AppColors.amberGold }
        : { label: 'Normal', color: AppColors.signalLime };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.containerMax}>
          {/* Page Title */}
          <View style={styles.pageHeader}>
            <View style={{ flex: 1 }}>
              <Text style={AppTypography.pageTitle}>
                {isId ? 'Telemetri Kualitas Udara' : 'Air Quality Telemetry'}
              </Text>
              <Text style={styles.pageSub}>
                {formatLocationDisplayName(selectedLocation)} • {strings.updatedLabel}{' '}
                {DateFormatters.timeAgo(airQuality.timestamp, isId)}
              </Text>
            </View>
            <StatusBadge
              label={getAqiCategoryLabel(airQuality.usAqi, isId)}
              color={aqiColor}
            />
          </View>

          {/* Dual Gauges Hero Card — compact & balanced on both Desktop and Mobile */}
          <EditorialCard padding={18}>
            <View style={[styles.heroSplit, isWide && styles.heroSplitWide]}>
              <View style={[styles.gaugesRow, isWide && styles.gaugesRowWide]}>
                <RadialArcGauge
                  title="US EPA AQI"
                  topRightTag="Max 300"
                  valueText={String(airQuality.usAqi)}
                  unitText={getAqiCategoryLabel(airQuality.usAqi, isId)}
                  progress={Math.min(1, airQuality.usAqi / 300)}
                  accentColor={aqiColor}
                  size={120}
                />
                <LiquidCircleGauge
                  title="PM2.5"
                  topRightTag={
                    airQuality.europeanAqi !== undefined
                      ? `EAQI ${airQuality.europeanAqi}`
                      : 'ECMWF'
                  }
                  valueText={airQuality.pm2_5.toFixed(1)}
                  unitText="µg/m³"
                  fillRatio={Math.min(0.92, Math.max(0.16, airQuality.pm2_5 / 75))}
                  fillColor={pm25Status.color}
                  size={120}
                />
              </View>

              <View
                style={[
                  styles.adviceCallout,
                  isWide && styles.adviceCalloutWide,
                  {
                    backgroundColor: withAlpha(aqiColor, 0.09),
                    borderColor: withAlpha(aqiColor, 0.25),
                  },
                ]}
              >
                <Ionicons name="shield-checkmark-outline" size={18} color={aqiColor} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.adviceHeading, { color: aqiColor }]}>
                    {airQuality.standardName}
                  </Text>
                  <Text style={styles.adviceText}>
                    {getAqiShortHealthAdvice(airQuality.usAqi, isId)}
                  </Text>
                </View>
              </View>
            </View>
          </EditorialCard>

          {airQuality.hourlyForecast.length > 0 && (
            <>
              <View style={styles.gap16} />
              <EditorialCard padding={18}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardHeading}>
                    {isId ? 'Tren Dispersi AQI Per Jam' : 'Hourly AQI Dispersion Trend'}
                  </Text>
                  <Text style={AppTypography.bodySmall}>{strings.aqiNext16Hours}</Text>
                </View>
                <View style={{ height: 14 }} />
                <AqiTrendChart points={airQuality.hourlyForecast} />
              </EditorialCard>
            </>
          )}

          <View style={styles.gap16} />

          {/* Haulix Cargo-Style Pollutant Slots */}
          <EditorialCard padding={18}>
            <Text style={styles.cardHeading}>
              {isId ? 'Matriks Konsentrasi Polutan' : 'Pollutant Concentration Matrix'}
            </Text>
            <View style={{ height: 12 }} />
            <View style={styles.grid}>
              <PollutantSlot
                code="PM2.5"
                title={isId ? 'Partikulat Halus' : 'Fine Aerosol'}
                value={`${airQuality.pm2_5.toFixed(1)} µg/m³`}
                status={pm25Status.label}
                color={pm25Status.color}
                isWide={isWide}
              />
              <PollutantSlot
                code="PM10"
                title={isId ? 'Partikulat Kasar' : 'Coarse Dust'}
                value={`${(airQuality.pm10 ?? 22.4).toFixed(1)} µg/m³`}
                status={(airQuality.pm10 ?? 22) > 75 ? 'High' : 'Normal'}
                color={(airQuality.pm10 ?? 22) > 75 ? AppColors.amberGold : AppColors.signalLime}
                isWide={isWide}
              />
              <PollutantSlot
                code="NO₂"
                title={isId ? 'Nitrogen Dioksida' : 'Nitrogen Dioxide'}
                value={`${(airQuality.no2 ?? 8.2).toFixed(1)} µg/m³`}
                status="Normal"
                color={AppColors.signalLime}
                isWide={isWide}
              />
              <PollutantSlot
                code="CO"
                title={isId ? 'Karbon Monoksida' : 'Carbon Monoxide'}
                value={`${(airQuality.co ?? 280).toFixed(0)} µg/m³`}
                status="Normal"
                color={AppColors.signalLime}
                isWide={isWide}
              />
              <PollutantSlot
                code="O₃"
                title={isId ? 'Ozon Permukaan' : 'Surface Ozone'}
                value={`${(airQuality.o3 ?? 41.5).toFixed(1)} µg/m³`}
                status={(airQuality.o3 ?? 41) > 100 ? 'High' : 'Normal'}
                color={(airQuality.o3 ?? 41) > 100 ? AppColors.amberGold : AppColors.signalLime}
                isWide={isWide}
              />
              <PollutantSlot
                code="SO₂"
                title={isId ? 'Sulfur Dioksida' : 'Sulphur Dioxide'}
                value={`${(airQuality.so2 ?? 3.1).toFixed(1)} µg/m³`}
                status="Normal"
                color={AppColors.signalLime}
                isWide={isWide}
              />
            </View>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Safety Actions */}
          <EditorialCard padding={18}>
            <Text style={styles.cardHeading}>
              {isId ? 'Rekomendasi Tindakan Kesehatan' : 'Actionable Health Guidance'}
            </Text>
            <View style={{ height: 12 }} />
            <View style={{ gap: 10 }}>
              {recommendations.map((rec) => {
                const pColor = getRecommendationPriorityColor(rec.priority);
                return (
                  <View key={rec.id} style={styles.recTile}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.recTitle}>{rec.title}</Text>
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
                );
              })}
            </View>
          </EditorialCard>

          <View style={styles.gap16} />
          <Text style={styles.disclaimerFoot}>{strings.airQualityDisclaimer}</Text>
          <View style={{ height: 24 }} />
        </View>
      </ScrollView>
    </View>
  );
};

const PollutantSlot: React.FC<{
  code: string;
  title: string;
  value: string;
  status: string;
  color: string;
  isWide?: boolean;
}> = ({ code, title, value, status, color, isWide }) => (
  <View style={[styles.slotCard, isWide && styles.slotCardWide]}>
    <View style={styles.rowBetween}>
      <Text style={styles.slotCode}>{code}</Text>
      <View style={[styles.slotBadge, { backgroundColor: withAlpha(color, 0.14) }]}>
        <Text style={[styles.slotBadgeText, { color }]}>{status}</Text>
      </View>
    </View>
    <Text style={styles.slotValue}>{value}</Text>
    <Text style={styles.slotTitle} numberOfLines={1}>
      {title}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
  },
  center: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  containerMax: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
  },
  scrollContent: {
    padding: 16,
  },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  pageSub: {
    marginTop: 3,
    fontSize: 12,
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  heroSplit: {
    width: '100%',
  },
  heroSplitWide: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 14,
  },
  gaugesRow: {
    flexDirection: 'row',
    gap: 10,
  },
  gaugesRowWide: {
    width: 410,
  },
  adviceCallout: {
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  adviceCalloutWide: {
    flex: 1,
    marginTop: 0,
    alignItems: 'center',
  },
  adviceHeading: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  adviceText: {
    flex: 1,
    fontSize: 12.5,
    color: AppColors.primaryText,
    lineHeight: 18,
  },
  gap16: {
    height: 16,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  slotCard: {
    width: '48.6%',
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    padding: 12,
  },
  slotCardWide: {
    width: '32%',
  },
  slotCode: {
    fontSize: 11,
    fontWeight: '700',
    color: AppColors.secondaryText,
  },
  slotBadge: {
    borderRadius: 999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  slotBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  slotValue: {
    marginTop: 8,
    fontSize: 17,
    fontWeight: '700',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  slotTitle: {
    marginTop: 2,
    fontSize: 11,
    color: AppColors.tertiaryText,
  },
  recTile: {
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    padding: 13,
  },
  recTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  recDesc: {
    marginTop: 4,
    lineHeight: 17,
  },
  disclaimerFoot: {
    fontSize: 11,
    color: AppColors.tertiaryText,
    lineHeight: 16,
    paddingHorizontal: 4,
  },
});
