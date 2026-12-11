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
import { withAlpha } from '../../../core/theme/colors';
import { useAppTheme, useThemeStyles, type ThemeColors } from '../../../core/theme/AppThemeContext';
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
import { AqiTrendChart } from './AqiTrendChart';

export const AirQualityScreen: React.FC = () => {
  const { colors, typography } = useAppTheme();
  const styles = useThemeStyles(createStyles);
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
        <ActivityIndicator size="large" color={colors.signalLime} />
      </View>
    );
  }

  if (airQualityError && !airQuality) {
    return (
      <View style={styles.center}>
        <Text style={typography.bodyMedium}>
          {isId ? 'Gagal memuat kualitas udara:' : 'Error loading air quality:'}{' '}
          {airQualityError}
        </Text>
      </View>
    );
  }

  if (!airQuality) return null;

  const aqiColor = getAqiCategoryColor(airQuality.usAqi);
  const aqiLabel = getAqiCategoryLabel(airQuality.usAqi, isId);
  const pm25Status =
    airQuality.pm2_5 > 55
      ? { label: isId ? 'Tinggi' : 'High', color: colors.emberVermilion }
      : airQuality.pm2_5 > 25
        ? { label: isId ? 'Sedang' : 'Moderate', color: colors.amberGold }
        : { label: isId ? 'Baik' : 'Good', color: colors.signalLime };

  // Hanya polutan yang benar-benar dikirim API; status hanya bila ada ambang yang jelas.
  const levelOf = (value: number, high: number) =>
    value > high
      ? { label: isId ? 'Tinggi' : 'High', color: colors.amberGold }
      : { label: isId ? 'Baik' : 'Good', color: colors.signalLime };
  const pollutants: {
    code: string;
    title: string;
    value: string;
    level?: { label: string; color: string };
  }[] = [
    {
      code: 'PM2.5',
      title: isId ? 'Partikel halus (asap)' : 'Fine particles (smoke)',
      value: `${airQuality.pm2_5.toFixed(1)} µg/m³`,
      level: pm25Status,
    },
  ];
  if (airQuality.pm10 !== undefined) {
    pollutants.push({
      code: 'PM10',
      title: isId ? 'Partikel kasar (debu)' : 'Coarse particles (dust)',
      value: `${airQuality.pm10.toFixed(1)} µg/m³`,
      level: levelOf(airQuality.pm10, 75),
    });
  }
  if (airQuality.no2 !== undefined) {
    pollutants.push({
      code: 'NO₂',
      title: isId ? 'Nitrogen dioksida' : 'Nitrogen dioxide',
      value: `${airQuality.no2.toFixed(1)} µg/m³`,
    });
  }
  if (airQuality.co !== undefined) {
    pollutants.push({
      code: 'CO',
      title: isId ? 'Karbon monoksida' : 'Carbon monoxide',
      value: `${airQuality.co.toFixed(0)} µg/m³`,
    });
  }
  if (airQuality.o3 !== undefined) {
    pollutants.push({
      code: 'O₃',
      title: isId ? 'Ozon permukaan' : 'Surface ozone',
      value: `${airQuality.o3.toFixed(1)} µg/m³`,
      level: levelOf(airQuality.o3, 100),
    });
  }
  if (airQuality.so2 !== undefined) {
    pollutants.push({
      code: 'SO₂',
      title: isId ? 'Sulfur dioksida' : 'Sulphur dioxide',
      value: `${airQuality.so2.toFixed(1)} µg/m³`,
    });
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.containerMax}>
          {/* Page Title */}
          <View style={styles.pageHeader}>
            <View style={{ flex: 1 }}>
              <Text style={typography.pageTitle}>
                {isId ? 'Kualitas Udara' : 'Air Quality'}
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

          {/* Jawaban utama: kategori, angka, dan saran kesehatan */}
          <EditorialCard padding={20}>
            <View style={styles.heroTop}>
              <View style={[styles.statusDot, { backgroundColor: aqiColor }]} />
              <Text style={[styles.heroWord, { color: aqiColor }]} accessibilityRole="header">
                {aqiLabel}
              </Text>
            </View>
            <Text style={styles.heroMeta}>
              AQI {airQuality.usAqi} • PM2.5 {airQuality.pm2_5.toFixed(1)} µg/m³
              {airQuality.europeanAqi !== undefined ? ` • EAQI ${airQuality.europeanAqi}` : ''}
            </Text>

            <View
              style={[
                styles.adviceCallout,
                {
                  backgroundColor: withAlpha(aqiColor, 0.09),
                  borderColor: withAlpha(aqiColor, 0.25),
                },
              ]}
            >
              <Ionicons name="shield-checkmark-outline" size={20} color={aqiColor} />
              <View style={{ flex: 1 }}>
                <Text style={styles.adviceText}>
                  {getAqiShortHealthAdvice(airQuality.usAqi, isId)}
                </Text>
                <Text style={styles.adviceSource}>{airQuality.standardName}</Text>
              </View>
            </View>
          </EditorialCard>

          {airQuality.hourlyForecast.length > 0 && (
            <>
              <View style={styles.gap16} />
              <EditorialCard padding={18}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardHeading}>
                    {isId ? 'Perkiraan AQI per jam' : 'Hourly AQI forecast'}
                  </Text>
                  <Text style={typography.bodySmall}>{strings.aqiNext16Hours}</Text>
                </View>
                <View style={{ height: 14 }} />
                <AqiTrendChart points={airQuality.hourlyForecast} />
              </EditorialCard>
            </>
          )}

          <View style={styles.gap16} />

          <EditorialCard padding={18}>
            <Text style={styles.cardHeading}>
              {isId ? 'Kadar polutan' : 'Pollutant levels'}
            </Text>
            <View style={{ height: 12 }} />
            <View style={styles.grid}>
              {pollutants.map((p) => (
                <PollutantSlot
                  key={p.code}
                  code={p.code}
                  title={p.title}
                  value={p.value}
                  status={p.level?.label}
                  color={p.level?.color}
                  isWide={isWide}
                />
              ))}
            </View>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Safety Actions */}
          <EditorialCard padding={18}>
            <Text style={styles.cardHeading}>
              {isId ? 'Saran kesehatan' : 'Health guidance'}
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
                    <Text style={[typography.bodySmall, styles.recDesc]}>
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
  status?: string;
  color?: string;
  isWide?: boolean;
}> = ({ code, title, value, status, color, isWide }) => {
  const { colors } = useAppTheme();
  const styles = useThemeStyles(createStyles);
  return (
  <View style={[styles.slotCard, isWide && styles.slotCardWide]}>
    <View style={styles.rowBetween}>
      <Text style={styles.slotCode}>{code}</Text>
      {status && color ? (
        <View style={[styles.slotBadge, { backgroundColor: withAlpha(color, 0.14) }]}>
          <Text style={[styles.slotBadgeText, { color }]}>{status}</Text>
        </View>
      ) : null}
    </View>
    <Text style={styles.slotValue}>{value}</Text>
    <Text style={styles.slotTitle} numberOfLines={1}>
      {title}
    </Text>
  </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  center: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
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
    color: colors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  heroWord: {
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  heroMeta: {
    marginTop: 6,
    fontSize: 13,
    color: colors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  adviceSource: {
    marginTop: 6,
    fontSize: 12,
    color: colors.secondaryText,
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
    color: colors.primaryText,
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
    color: colors.primaryText,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  slotCard: {
    width: '48.6%',
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    padding: 12,
  },
  slotCardWide: {
    width: '32%',
  },
  slotCode: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.secondaryText,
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
    color: colors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  slotTitle: {
    marginTop: 2,
    fontSize: 11,
    color: colors.tertiaryText,
  },
  recTile: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    padding: 13,
  },
  recTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryText,
  },
  recDesc: {
    marginTop: 4,
    lineHeight: 17,
  },
  disclaimerFoot: {
    fontSize: 11,
    color: colors.tertiaryText,
    lineHeight: 16,
    paddingHorizontal: 4,
  },
});
