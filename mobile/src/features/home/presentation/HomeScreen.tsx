import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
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
import Svg, { Line } from 'react-native-svg';
import { AppConstants } from '../../../core/constants/appConstants';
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
import { getHotspotStatusColor } from '../../hotspots/data/hotspotModel';
import { formatLocationDisplayName } from '../../profile/data/locationPreset';
import {
  getRecommendationPriorityColor,
  getRecommendationPriorityLabel,
} from '../../recommendations/domain/recommendationModel';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { LocationSelectorModal } from '../../shared/widgets/LocationSelectorModal';
import { StatusBadge } from '../../shared/widgets/StatusBadge';
import {
  getWeatherDescription,
  getWindDirectionLabel,
} from '../../weather/data/weatherModel';

export const HomeScreen: React.FC = () => {
  const {
    locale,
    setLocale,
    strings,
    selectedLocation,
    selectLocation,
    alertRadiusKm,
    airQuality,
    airQualityLoading,
    airQualityError,
    hotspots,
    hotspotsLoading,
    hotspotsError,
    weather,
    weatherLoading,
    primaryRecommendation,
    refreshAll,
    setCurrentTab,
    lastUpdatedAt,
  } = useFireguard();

  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { width } = useWindowDimensions();
  const isWide = width >= 860;
  const isId = locale === 'id';

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAll();
    setRefreshing(false);
  };

  const airQualityCard =
    airQualityLoading && !airQuality ? (
      <EditorialCard>
        <View style={styles.loadingBox}>
          <ActivityIndicator color={AppColors.primaryForest} />
        </View>
      </EditorialCard>
    ) : airQualityError && !airQuality ? (
      <EditorialCard>
        <Text style={AppTypography.bodyMedium}>
          {isId ? 'Gagal memuat kualitas udara:' : 'Unable to load air quality:'}{' '}
          {airQualityError}
        </Text>
      </EditorialCard>
    ) : airQuality ? (
      <EditorialCard padding={18} onPress={() => setCurrentTab(2)}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="cloud-outline" size={18} color={AppColors.primaryForest} />
            <Text style={styles.cardUpperTitle}>{strings.airQualityIndexTitle}</Text>
          </View>
          <StatusBadge
            label={getAqiCategoryLabel(airQuality.usAqi, isId)}
            color={getAqiCategoryColor(airQuality.usAqi)}
            iconName={getAqiCategoryIconName(airQuality.usAqi)}
          />
        </View>

        <View style={styles.aqiHeroRow}>
          <Text style={styles.aqiScore}>{airQuality.usAqi}</Text>
          <Text style={styles.aqiUnit}>US EPA AQI</Text>
          <View style={styles.aqiRightMeta}>
            <Text style={styles.pm25Text}>
              PM2.5: {airQuality.pm2_5.toFixed(1)} µg/m³
            </Text>
            <Text style={AppTypography.bodySmall}>{strings.modelEcwmF}</Text>
          </View>
        </View>

        <View style={styles.adviceBanner}>
          <Ionicons name="arrow-forward" size={14} color={AppColors.primaryForest} />
          <Text style={styles.adviceBannerText} numberOfLines={2}>
            {getAqiShortHealthAdvice(airQuality.usAqi, isId)}
          </Text>
        </View>
      </EditorialCard>
    ) : null;

  const weatherCard =
    weatherLoading && !weather ? (
      <EditorialCard>
        <View style={styles.loadingBoxSmall}>
          <ActivityIndicator color={AppColors.primaryForest} />
        </View>
      </EditorialCard>
    ) : weather ? (
      <EditorialCard padding={16}>
        <View style={styles.weatherRow}>
          <View style={styles.weatherIconBox}>
            <Ionicons name="sunny-outline" size={26} color={AppColors.primaryForest} />
          </View>
          <View style={styles.weatherDescCol}>
            <Text style={styles.weatherUpperLabel}>
              {isId ? 'CUACA SAAT INI' : 'CURRENT WEATHER'}
            </Text>
            <Text style={styles.weatherDescText}>
              {getWeatherDescription(weather.weatherCode, isId)}
            </Text>
          </View>
          <View style={styles.weatherTempCol}>
            <Text style={styles.weatherTemp}>{weather.temperature.toFixed(1)}°C</Text>
            <Text style={styles.weatherSubStats}>
              💧 {weather.relativeHumidity}%  💨 {weather.windSpeed.toFixed(0)} km/h{' '}
              {getWindDirectionLabel(weather.windDirection, isId)}
            </Text>
          </View>
        </View>
      </EditorialCard>
    ) : null;

  const hotspotCard =
    hotspotsLoading && hotspots.length === 0 ? (
      <EditorialCard>
        <View style={styles.loadingBoxSmall}>
          <ActivityIndicator color={AppColors.primaryForest} />
        </View>
      </EditorialCard>
    ) : hotspotsError && hotspots.length === 0 ? (
      <EditorialCard>
        <Text style={AppTypography.bodyMedium}>
          {isId ? 'Gagal memuat titik panas:' : 'Error loading hotspots:'} {hotspotsError}
        </Text>
      </EditorialCard>
    ) : (
      <EditorialCard padding={18} onPress={() => setCurrentTab(1)}>
        <View style={styles.cardHeaderRow}>
          <View style={styles.cardTitleRow}>
            <Ionicons name="radio-outline" size={18} color={AppColors.alertOrange} />
            <Text style={styles.cardUpperTitle}>{strings.thermalAnomaliesTitle}</Text>
          </View>
          {hotspots.length > 0 && hotspots[0].isDemo && (
            <StatusBadge label={strings.demoDataLabel} color="#6B7280" showDot={false} />
          )}
        </View>

        <View style={styles.hotspotSummaryRow}>
          <View
            style={[
              styles.hotspotCountBox,
              {
                backgroundColor:
                  hotspots.length > 0
                    ? withAlpha(AppColors.alertOrange, 0.12)
                    : AppColors.forestSurface,
                borderColor:
                  hotspots.length > 0
                    ? withAlpha(AppColors.alertOrange, 0.3)
                    : AppColors.borderSubtle,
              },
            ]}
          >
            <Text
              style={[
                styles.hotspotCountNum,
                {
                  color:
                    hotspots.length > 0 ? AppColors.alertOrange : AppColors.primaryForest,
                },
              ]}
            >
              {hotspots.length}
            </Text>
            <Text style={styles.hotspotCountLabel}>{strings.detectedLabel}</Text>
          </View>

          <View style={styles.hotspotInfoCol}>
            <Text style={styles.hotspotNearestText}>
              {hotspots.length > 0
                ? strings.nearestHotspot(hotspots[0].distanceKm?.toFixed(1) ?? '—')
                : strings.noHotspotsNearby}
            </Text>
            <Text style={AppTypography.bodySmall}>
              {hotspots.length > 0
                ? `${strings.satellite}: ${hotspots[0].satellite} • FRP ${hotspots[0].frp.toFixed(1)} MW`
                : strings.monitoredViaViirs}
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={20} color={AppColors.secondaryText} />
        </View>
      </EditorialCard>
    );

  const recommendationCard = (
    <EditorialCard
      padding={16}
      borderColor={withAlpha(AppColors.primaryForest, 0.3)}
      borderWidth={1.2}
      backgroundColor="#1B2430"
    >
      <View style={styles.recRow}>
        <View style={styles.recIconBox}>
          <Ionicons
            name={primaryRecommendation.iconName as React.ComponentProps<typeof Ionicons>['name']}
            size={20}
            color={AppColors.primaryForest}
          />
        </View>
        <View style={styles.recContent}>
          <View style={styles.recHeader}>
            <Text style={styles.recUpperLabel}>{strings.safetyRecommendationTitle}</Text>
            <StatusBadge
              label={getRecommendationPriorityLabel(primaryRecommendation.priority, isId)}
              color={getRecommendationPriorityColor(primaryRecommendation.priority)}
            />
          </View>
          <Text style={styles.recTitle}>{primaryRecommendation.title}</Text>
          <Text style={styles.recDesc}>{primaryRecommendation.description}</Text>
        </View>
      </View>
    </EditorialCard>
  );

  const radarPreviewCard = (
    <EditorialCard padding={0}>
      <View style={styles.mapPreviewHeader}>
        <Text style={styles.cardUpperTitle}>{strings.regionalRadarTitle}</Text>
        <Text style={AppTypography.bodySmall}>
          {strings.radiusLabel}: {Math.round(alertRadiusKm)} km
        </Text>
      </View>

      <View style={styles.mapPreviewBox}>
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 360 150" preserveAspectRatio="none">
          {Array.from({ length: 13 }).map((_, i) => (
            <Line
              key={`vx-${i}`}
              x1={i * 30}
              y1={0}
              x2={i * 30}
              y2={150}
              stroke="#222B36"
              strokeWidth={0.8}
            />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <Line
              key={`hy-${i}`}
              x1={0}
              y1={i * 30}
              x2={360}
              y2={i * 30}
              stroke="#222B36"
              strokeWidth={0.8}
            />
          ))}
        </Svg>

        <View style={styles.centerMarkerWrap}>
          <View style={styles.centerBadge}>
            <Text style={styles.centerBadgeText}>{selectedLocation.name}</Text>
          </View>
          <Ionicons name="locate" size={18} color={AppColors.primaryForest} />
        </View>

        {hotspots.slice(0, 2).map((hs, i) => (
          <View
            key={hs.id}
            style={[
              styles.miniPin,
              i === 0 ? { top: 24, right: 40 } : { bottom: 30, left: 56 },
              { backgroundColor: getHotspotStatusColor(hs.confidence) },
            ]}
          >
            <Text style={styles.miniPinText}>{Math.round(hs.brightness)}K</Text>
          </View>
        ))}

        <TouchableOpacity
          style={styles.exploreMapBtn}
          onPress={() => setCurrentTab(1)}
          activeOpacity={0.85}
        >
          <Ionicons name="compass-outline" size={16} color={AppColors.pureWhite} />
          <Text style={styles.exploreMapText}>{strings.exploreFullMap}</Text>
        </TouchableOpacity>
      </View>
    </EditorialCard>
  );

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={AppColors.primaryForest}
            colors={[AppColors.primaryForest]}
          />
        }
      >
        {/* Editorial Header Bar */}
        <View style={styles.header}>
          <View style={styles.containerMax}>
            <View style={styles.headerTopRow}>
              <View style={styles.brandRow}>
                <View style={styles.brandIcon}>
                  <Ionicons name="flame" size={17} color={AppColors.pureWhite} />
                </View>
                <Text style={AppTypography.wordmark}>{AppConstants.appName}</Text>
              </View>

              <View style={styles.headerActions}>
                <View style={styles.syncBadge}>
                  <View style={styles.syncDot} />
                  <Text style={[AppTypography.badgeLabel, styles.syncText]}>
                    {strings.satelliteSync}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.langChip}
                  onPress={() => setLocale(isId ? 'en' : 'id')}
                  activeOpacity={0.75}
                >
                  <Text style={styles.langChipText}>{isId ? 'ID' : 'EN'}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.refreshIconBtn}
                  onPress={onRefresh}
                  disabled={refreshing}
                  accessibilityLabel={strings.mapRefresh}
                >
                  <Ionicons
                    name="refresh"
                    size={16}
                    color={refreshing ? AppColors.secondaryText : AppColors.pureWhite}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.headerMetaRow}>
              <TouchableOpacity
                style={styles.locationPill}
                onPress={() => setLocationModalVisible(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="location-outline" size={16} color="#A9B8C6" />
                <Text style={styles.locationText}>{formatLocationDisplayName(selectedLocation)}</Text>
                <Ionicons name="chevron-down" size={16} color="#A9B8C6" />
              </TouchableOpacity>

              <Text style={styles.observedLine}>
                {strings.observedLabel}:{' '}
                {GeoUtils.formatCoordinate(selectedLocation.latitude, selectedLocation.longitude)} •{' '}
                {strings.updatedLabel} {DateFormatters.timeAgo(lastUpdatedAt, isId)}
              </Text>
            </View>
          </View>
        </View>

        {/* Scientific Disclaimer Strip */}
        <View style={styles.disclaimerStrip}>
          <View style={[styles.containerMax, styles.disclaimerInner]}>
            <Ionicons name="information-circle-outline" size={15} color={AppColors.secondaryText} />
            <Text style={[AppTypography.bodySmall, styles.disclaimerText]}>
              {strings.satelliteDisclaimer}
            </Text>
          </View>
        </View>

        {/* Main Content Body */}
        <View style={styles.body}>
          <View style={styles.containerMax}>
            {isWide ? (
              <View style={styles.gridWrap}>
                <View style={styles.gridRow}>
                  <View style={styles.gridCol}>{airQualityCard}</View>
                  <View style={styles.gridCol}>
                    {weatherCard}
                    <View style={styles.gap16} />
                    {hotspotCard}
                  </View>
                </View>
                <View style={styles.gap16} />
                <View style={styles.gridRow}>
                  <View style={styles.gridCol}>{recommendationCard}</View>
                  <View style={styles.gridCol}>{radarPreviewCard}</View>
                </View>
              </View>
            ) : (
              <>
                {airQualityCard}
                <View style={styles.gap16} />
                {weatherCard}
                <View style={styles.gap16} />
                {hotspotCard}
                <View style={styles.gap16} />
                {recommendationCard}
                <View style={styles.gap16} />
                {radarPreviewCard}
              </>
            )}

            <View style={{ height: 24 }} />
          </View>
        </View>
      </ScrollView>

      <LocationSelectorModal
        visible={locationModalVisible}
        onClose={() => setLocationModalVisible(false)}
        selectedId={selectedLocation.id}
        onSelect={selectLocation}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AppColors.warmOffWhite,
  },
  scroll: {
    flex: 1,
  },
  containerMax: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
  },
  header: {
    backgroundColor: AppColors.barBg,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.borderSubtle,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: AppColors.alertOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.deepForest,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 0.8,
    borderColor: '#334154',
    gap: 5,
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  syncText: {
    color: '#FFB48A',
    fontSize: 9.5,
  },
  langChip: {
    backgroundColor: AppColors.forestSurface,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: AppColors.borderSubtle,
  },
  langChipText: {
    color: AppColors.pureWhite,
    fontSize: 10.5,
    fontWeight: '700',
  },
  refreshIconBtn: {
    backgroundColor: AppColors.forestSurface,
    padding: 5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: AppColors.borderSubtle,
  },
  headerMetaRow: {
    marginTop: 14,
  },
  locationPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#222C38',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 0.8,
    borderColor: '#334154',
    gap: 6,
  },
  locationText: {
    fontSize: 14,
    fontWeight: '600',
    color: AppColors.pureWhite,
  },
  observedLine: {
    marginTop: 10,
    fontSize: 11,
    color: '#8F9BAA',
  },
  disclaimerStrip: {
    backgroundColor: '#1A212B',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  disclaimerInner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  disclaimerText: {
    flex: 1,
    color: '#9AA6B3',
    fontSize: 11,
    lineHeight: 15,
  },
  body: {
    padding: 18,
  },
  gridWrap: {
    width: '100%',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'stretch',
  },
  gridCol: {
    flex: 1,
  },
  gap16: {
    height: 16,
  },
  loadingBox: {
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingBoxSmall: {
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  cardUpperTitle: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: AppColors.secondaryText,
  },
  aqiHeroRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 14,
  },
  aqiScore: {
    fontSize: 48,
    fontWeight: '800',
    color: AppColors.primaryText,
    letterSpacing: -1,
    lineHeight: 52,
  },
  aqiUnit: {
    marginLeft: 8,
    marginBottom: 8,
    fontSize: 11,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  aqiRightMeta: {
    flex: 1,
    alignItems: 'flex-end',
    marginBottom: 6,
  },
  pm25Text: {
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.primaryText,
    marginBottom: 2,
  },
  adviceBanner: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.forestSurface,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  adviceBannerText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '500',
    color: AppColors.primaryText,
  },
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weatherIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: AppColors.forestSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherDescCol: {
    flex: 1,
    marginLeft: 14,
  },
  weatherUpperLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: AppColors.secondaryText,
  },
  weatherDescText: {
    marginTop: 3,
    fontSize: 14,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  weatherTempCol: {
    alignItems: 'flex-end',
  },
  weatherTemp: {
    fontSize: 22,
    fontWeight: '800',
    color: AppColors.primaryText,
    letterSpacing: -0.5,
  },
  weatherSubStats: {
    marginTop: 2,
    fontSize: 11,
    color: AppColors.secondaryText,
  },
  hotspotSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },
  hotspotCountBox: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  hotspotCountNum: {
    fontSize: 28,
    fontWeight: '800',
  },
  hotspotCountLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  hotspotInfoCol: {
    flex: 1,
    marginLeft: 14,
  },
  hotspotNearestText: {
    fontSize: 14,
    fontWeight: '600',
    color: AppColors.primaryText,
    marginBottom: 3,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  recIconBox: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: withAlpha(AppColors.primaryForest, 0.12),
    marginRight: 12,
  },
  recContent: {
    flex: 1,
  },
  recHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  recUpperLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: AppColors.secondaryText,
    letterSpacing: 0.8,
  },
  recTitle: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  recDesc: {
    marginTop: 4,
    fontSize: 11.5,
    color: '#A9B4C0',
    lineHeight: 16,
  },
  mapPreviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  mapPreviewBox: {
    height: 150,
    width: '100%',
    backgroundColor: '#0F141A',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  centerMarkerWrap: {
    alignItems: 'center',
  },
  centerBadge: {
    backgroundColor: AppColors.deepForest,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginBottom: 3,
  },
  centerBadgeText: {
    color: AppColors.pureWhite,
    fontSize: 10,
    fontWeight: '600',
  },
  miniPin: {
    position: 'absolute',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  miniPinText: {
    color: AppColors.pureWhite,
    fontSize: 9,
    fontWeight: '700',
  },
  exploreMapBtn: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AppColors.primaryForest,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  exploreMapText: {
    color: AppColors.pureWhite,
    fontSize: 12,
    fontWeight: '600',
  },
});
