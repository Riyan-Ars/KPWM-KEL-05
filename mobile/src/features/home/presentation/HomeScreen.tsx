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
import { withAlpha } from '../../../core/theme/colors';
import { useAppTheme, useThemeStyles, type ThemeColors } from '../../../core/theme/AppThemeContext';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { GeoUtils } from '../../../core/utils/geoUtils';
import { useFireguard } from '../../../state/FireguardContext';
import { AqiScale } from '../../../frontend-ui/AqiScale';
import { MetricCard } from '../../../frontend-ui/MetricCard';
import { UiTokens } from '../../../frontend-ui/tokens';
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
  const { colors, typography } = useAppTheme();
  const styles = useThemeStyles(createStyles);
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
    primaryRecommendation,
    recommendations,
    refreshAll,
    setCurrentTab,
        focusHotspotOnMap,
    lastUpdatedAt,
  } = useFireguard();

  const [refreshing, setRefreshing] = useState(false);
  const [expandedHotspotId, setExpandedHotspotId] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  const isTablet = width >= 768;
  const isWide = width >= 1120;
  const isId = locale === 'id';
  const radiusKm = Math.round(alertRadiusKm);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshAll();
    } finally {
      setRefreshing(false);
    }
  };

  // Nilai nyata saja: tidak ada angka cadangan yang tampil seolah-olah data asli.
  const aqiVal: number | null = airQuality?.usAqi ?? null;
  const aqiColor = aqiVal !== null ? getAqiCategoryColor(aqiVal) : colors.secondaryText;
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
        ? colors.emberVermilion
        : riskLevel === 'moderate'
          ? colors.amberGold
          : riskLevel === 'low'
            ? colors.signalLime
            : colors.secondaryText;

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
  const advisoryColor =
    primaryRecommendation.category === 'emergency'
      ? getRecommendationPriorityColor(primaryRecommendation.priority)
      : aqiVal !== null
        ? aqiColor
        : getRecommendationPriorityColor(primaryRecommendation.priority);

  // 1. Jawaban utama: status, ringkasan, tindakan.
  const statusIcon: React.ComponentProps<typeof Ionicons>['name'] =
    telemetry.riskLevel === 'high'
      ? 'flame'
      : telemetry.riskLevel === 'moderate'
        ? 'alert-circle'
        : telemetry.riskLevel === 'low'
          ? 'shield-checkmark'
          : 'help-circle-outline';

  const statusPanel = (
    <EditorialCard
      padding={22}
      backgroundColor={withAlpha(telemetry.riskColor, 0.035)}
      borderColor={withAlpha(telemetry.riskColor, 0.28)}
    >
      <View style={styles.heroTopBar}>
        <View style={styles.heroLocationRow}>
          <Ionicons name="location-outline" size={16} color={colors.secondaryText} />
          <Text style={styles.locationLabel} numberOfLines={1}>
            {formatLocationDisplayName(selectedLocation)}
          </Text>
        </View>
        <View style={styles.radiusPill}>
          <Ionicons name="locate-outline" size={13} color={colors.skyCyan} />
          <Text style={styles.radiusText}>
            {isId ? `Radius ${radiusKm} km` : `${radiusKm} km radius`}
          </Text>
        </View>
      </View>

      {isInitialLoading ? (
        <View style={styles.heroLoading}>
          <ActivityIndicator color={colors.signalLime} />
          <Text style={styles.summaryText}>{isId ? 'Memuat data terbaru…' : 'Loading latest data…'}</Text>
        </View>
      ) : (
        <View style={[styles.heroSplit, isTablet && styles.heroSplitWide]}>
          <View style={styles.heroPrimaryCol}>
            <View style={styles.statusRow}>
              <View style={[styles.statusBadgeIcon, { backgroundColor: withAlpha(telemetry.riskColor, 0.14) }]}>
                <Ionicons name={statusIcon} size={22} color={telemetry.riskColor} />
              </View>
              <Text
                style={[styles.statusWord, { color: telemetry.riskColor }]}
                accessibilityRole="header"
              >
                {telemetry.riskLabel}
              </Text>
            </View>
            <Text style={styles.summaryText}>{summaryText}</Text>
            <Text style={styles.freshness}>
              {updatedText} • {isId ? 'Sumber: NASA FIRMS, Open-Meteo' : 'Source: NASA FIRMS, Open-Meteo'}
            </Text>
          </View>

          {telemetry.riskLevel !== 'unknown' && (
            <View style={[styles.heroActionCol, isTablet && styles.heroActionColWide]}>
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => setCurrentTab(primaryRecommendation.category === 'emergency' ? 3 : 2)}
                accessibilityRole="button"
                accessibilityLabel={`${primaryRecommendation.title}. ${primaryRecommendation.description}`}
                style={[
                  styles.actionBox,
                  {
                    backgroundColor: withAlpha(advisoryColor, 0.09),
                    borderColor: withAlpha(advisoryColor, 0.3),
                  },
                ]}
              >
                <View style={[styles.actionIconWrap, { backgroundColor: withAlpha(advisoryColor, 0.15) }]}>
                  <Ionicons
                    name={primaryRecommendation.iconName as React.ComponentProps<typeof Ionicons>['name']}
                    size={20}
                    color={advisoryColor}
                  />
                </View>
                <View style={styles.actionTextCol}>
                  <Text style={styles.actionTitle}>{primaryRecommendation.title}</Text>
                  <Text style={styles.actionDesc}>{primaryRecommendation.description}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.secondaryText} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </EditorialCard>
  );

  const conditionsPanel = (
    <View style={styles.metricsGrid}>
      <View style={[styles.metricFull, { flexBasis: isWide ? 0 : '47%' }]}>
      <MetricCard
        title={isId ? 'Kualitas udara' : 'Air quality'}
        icon="pulse-outline"
        color={aqiColor}
        value={aqiVal !== null ? String(aqiVal) : '—'}
        unit="US AQI"
        loading={airQualityLoading && !airQuality}
        note={airQualityError ? (isId ? 'Gagal memperbarui udara. Tarik untuk mencoba lagi.' : 'Air update failed. Pull to retry.') : aqiLabel ? `${aqiLabel}${pm25Val !== null ? ` · PM2.5 ${pm25Val.toFixed(0)} µg/m³` : ''}` : (isId ? 'Data belum tersedia' : 'Data unavailable')}
        onPress={() => setCurrentTab(2)}
      ><AqiScale value={aqiVal} /></MetricCard>
      </View>
      <View style={[styles.metricFull, { flexBasis: isWide ? 0 : '47%' }]}>
      <MetricCard
        icon="flame-outline"
        color={telemetry.withinRadiusCount > 0 ? colors.emberVermilion : colors.signalLime}
        title={isId ? `Hotspot sekitar · ${radiusKm} km` : `Nearby hotspots · ${radiusKm} km`}
        value={hotspotsError && hotspots.length === 0 ? '—' : String(telemetry.withinRadiusCount)}
        loading={hotspotsLoading && hotspots.length === 0}
        note={hotspotsError ? (isId ? 'Gagal memperbarui hotspot. Tarik untuk mencoba lagi.' : 'Hotspot update failed. Pull to retry.') : telemetry.nearestKm !== undefined ? strings.nearestHotspot(telemetry.nearestKm.toFixed(1)) : (isId ? 'Tidak ada hotspot terdeteksi di sekitar' : 'No nearby hotspots detected')}
        onPress={() => setCurrentTab(1)}
      />
      </View>
      <View style={[styles.metricFull, { flexBasis: isWide ? 0 : '47%' }]}>
      <MetricCard
        icon="navigate-outline"
        color={colors.skyCyan}
        title={isId ? 'Kecepatan angin' : 'Wind speed'}
        value={weather ? weather.windSpeed.toFixed(0) : '—'}
        unit={isId ? 'km/jam' : 'km/h'}
        loading={weatherLoading && !weather}
        note={weather ? getWindDirectionLabel(weather.windDirection, isId) : (isId ? 'Data belum tersedia' : 'Data unavailable')}
      />
      </View>
      <View style={[styles.metricFull, { flexBasis: isWide ? 0 : '47%' }]}>
      <MetricCard
        icon="thermometer-outline"
        color={colors.amberGold}
        title={isId ? 'Suhu & kelembapan' : 'Temperature & humidity'}
        value={weather ? weather.temperature.toFixed(1) : '—'}
        unit="°C"
        loading={weatherLoading && !weather}
        note={weather ? `${getWeatherDescription(weather.weatherCode, isId)} · ${weather.relativeHumidity}%` : (isId ? 'Data belum tersedia' : 'Data unavailable')}
      />
      </View>
    </View>
  );

  // 3. Titik api terdekat; istilah teknis dipindah ke "Detail teknis".
  const topHotspots = hotspots.slice(0, 5);
  const hotspotPanel = (
    <EditorialCard padding={18} style={isTablet ? styles.equalPanel : undefined}>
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
          <Ionicons name="arrow-forward" size={14} color={colors.primaryText} />
        </TouchableOpacity>
      </View>

      {hotspotsLoading && hotspots.length === 0 ? (
        <View style={styles.listLoader}>
          <ActivityIndicator color={colors.amberGold} />
        </View>
      ) : topHotspots.length === 0 ? (
        <View style={styles.emptyFeedBox}>
          <Text style={typography.bodyMedium}>{strings.noHotspotsNearby}</Text>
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
                    label={`${isId ? 'Yakin' : 'Conf'}: ${
                      hs.confidence === 'high'
                        ? isId
                          ? 'Tinggi'
                          : 'High'
                        : hs.confidence === 'nominal'
                          ? isId
                            ? 'Sedang'
                            : 'Med'
                          : isId
                            ? 'Rendah'
                            : 'Low'
                    }`}
                    color={confColor}
                    showDot={false}
                  />
                  <Ionicons
                    name={expanded ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={colors.secondaryText}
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
                      <Ionicons name="information-circle-outline" size={16} color={colors.amberGold} />
                      <Text style={styles.expandedNoteText}>{strings.satelliteDisclaimer}</Text>
                    </View>

                    <TouchableOpacity
                      style={styles.expandedActionBtn}
                      onPress={() => focusHotspotOnMap(hs)}
                      accessibilityRole="button"
                    >
                      <Ionicons name="navigate-outline" size={16} color={colors.primaryText} />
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

  // Panduan kesiapsiagaan statis (bukan data pemantauan): menjaga kartu saran
  // tetap berisi saat rekomendasi dinamis hanya menghasilkan satu item.
  const preparednessTips = [
    {
      id: 'mask_stock',
      icon: 'shield-outline' as const,
      title: isId ? 'Siapkan masker N95' : 'Keep N95 masks ready',
      desc: isId
        ? 'Simpan masker di tas dan kendaraan agar siaga saat asap menebal tanpa peringatan.'
        : 'Keep a mask in your bag and car so you are ready when smoke thickens without warning.',
    },
    {
      id: 'close_windows',
      icon: 'home-outline' as const,
      title: isId ? 'Tutup jendela saat asap pekat' : 'Close windows when smoke is thick',
      desc: isId
        ? 'Menutup ruangan menekan PM2.5 dalam ruang; buka ventilasi lagi setelah kabut asap mereda.'
        : 'Sealing the room reduces indoor PM2.5 quickly; ventilate again after the haze clears.',
    },
    {
      id: 'official_channel',
      icon: 'megaphone-outline' as const,
      title: isId ? 'Pantau kanal resmi' : 'Follow official channels',
      desc: isId
        ? 'Ikuti BPBD, BMKG, dan pemerintah daerah untuk instruksi evakuasi dan status darurat.'
        : 'Follow BPBD, BMKG and local government announcements for evacuation orders and emergency status.',
    },
    {
      id: 'go_bag',
      icon: 'bag-handle-outline' as const,
      title: isId ? 'Siapkan tas siaga bencana' : 'Prepare a go-bag',
      desc: isId
        ? 'Sediakan air, obat pribadi, dokumen penting, dan senter untuk kondisi darurat.'
        : 'Pack water, personal medication, important documents and a flashlight for emergencies.',
    },
  ];

  // Gabungkan saran dinamis dan panduan agar bagian ini tidak pernah kosong.
  const mergedAdvice = [
    ...otherAdvice.map((rec) => ({
      key: `rec-${rec.id}`,
      icon: rec.iconName as React.ComponentProps<typeof Ionicons>['name'],
      title: rec.title,
      desc: rec.description,
      color: getRecommendationPriorityColor(rec.priority),
      priorityLabel:
        rec.priority === 'high' ? getRecommendationPriorityLabel(rec.priority, isId) : null,
    })),
    ...preparednessTips.map((tip) => ({
      key: `tip-${tip.id}`,
      icon: tip.icon,
      title: tip.title,
      desc: tip.desc,
      color: colors.signalLime,
      priorityLabel: null,
    })),
  ];

  const advicePanel = (
    <EditorialCard padding={18} style={isTablet ? styles.equalPanel : undefined}>
      <View style={[styles.panelHeaderRow, styles.adviceHeaderRow]}>
        <View style={styles.flex1}>
          <Text style={styles.panelTitle} accessibilityRole="header">
            {isId ? 'Saran keselamatan' : 'Safety advice'}
          </Text>
          <Text style={styles.panelSub}>
            {isId ? 'Panduan cepat sesuai kondisi sekitar' : 'Quick guidance for current conditions'}
          </Text>
        </View>
        <StatusBadge
          label={`${mergedAdvice.length} ${isId ? 'saran' : 'tips'}`}
          color={colors.secondaryText}
          showDot={false}
        />
      </View>

      <View style={styles.adviceList}>
        {mergedAdvice.map((item) => (
          <View key={item.key} style={styles.adviceItem}>
            <View style={[styles.adviceIcon, { backgroundColor: withAlpha(item.color, 0.12) }]}>
              <Ionicons name={item.icon} size={16} color={item.color} />
            </View>
            <View style={styles.flex1}>
              <View style={styles.adviceHeader}>
                <Text style={styles.adviceTitle}>{item.title}</Text>
                {item.priorityLabel && (
                  <StatusBadge label={item.priorityLabel} color={item.color} showDot={false} />
                )}
              </View>
              <Text style={styles.adviceDesc}>{item.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={[styles.ghostPillBtn, styles.adviceCta]}
        onPress={() => setCurrentTab(3)}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={isId ? 'Buka semua peringatan' : 'Open all alerts'}
      >
        <Text style={styles.ghostPillText}>
          {isId ? 'Lihat semua peringatan' : 'View all alerts'}
        </Text>
        <Ionicons name="arrow-forward" size={14} color={colors.primaryText} />
      </TouchableOpacity>
    </EditorialCard>
  );

  const dashboardInfoPanel = (
    <EditorialCard padding={18} style={isTablet ? styles.infoPanel : undefined}>
      <Text style={styles.panelTitle}>{isId ? 'Sumber & pembaruan' : 'Sources & updates'}</Text>
      <Text style={[styles.panelSub, styles.sourceSummary]}>{updatedText}</Text>
      <View style={styles.sourceDivider} />
      <Text style={styles.sourceText}>
        {isId ? 'Titik api: NASA FIRMS' : 'Fire hotspots: NASA FIRMS'}
      </Text>
      <Text style={styles.sourceText}>Air quality & weather: Open-Meteo</Text>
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
            tintColor={colors.pureWhite}
            colors={[colors.signalLime]}
          />
        }
      >
        <View style={styles.containerMax}>
          <View style={styles.header}>
            <Text style={typography.pageTitle} accessibilityRole="header">
              {isId ? 'Kondisi di sekitar Anda' : 'Conditions near you'}
            </Text>
            <Text style={styles.headerNote}>{isId ? 'Pantau hotspot, udara, dan cuaca dalam satu pandangan.' : 'Hotspots, air quality, and weather at a glance.'}</Text>
          </View>

          {statusPanel}
          <View style={styles.gap16} />
          {conditionsPanel}
          <View style={styles.gap16} />
          {isTablet ? (
            <View style={styles.desktopGrid}>
              <View style={styles.desktopPanel}>{hotspotPanel}</View>
              <View style={styles.desktopPanel}>
                {advicePanel}
                <View style={styles.gap16} />
                {dashboardInfoPanel}
              </View>
            </View>
          ) : (
            <View>
              {hotspotPanel}
              <View style={styles.gap16} />
              {advicePanel}
              <View style={styles.gap16} />
              {dashboardInfoPanel}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const DetailCell: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  const styles = useThemeStyles(createStyles);
  return (
    <View style={styles.expandedCol}>
      <Text style={styles.expandedLabel}>{label}</Text>
      <Text style={styles.expandedVal}>{value}</Text>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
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
    maxWidth: UiTokens.contentMaxWidth,
    alignSelf: 'center',
  },
  flex1: {
    flex: 1,
    minWidth: 0,
  },
  header: {
    marginBottom: 18,
    gap: 4,
  },
  headerNote: { fontSize: 13.5, lineHeight: 20, color: colors.secondaryText },
  heroTopBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  heroLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  radiusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    backgroundColor: withAlpha(colors.skyCyan, 0.1),
  },
  radiusText: { fontSize: 12, fontWeight: '600', color: colors.skyCyan },
  heroSplit: {
    gap: 16,
  },
  heroSplitWide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  heroPrimaryCol: {
    flex: 1.15,
    minWidth: 0,
  },
  heroActionCol: {
    width: '100%',
  },
  heroActionColWide: {
    flex: 1,
    minWidth: 0,
  },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  metricFull: { flexGrow: 1, minWidth: 0 },
  desktopGrid: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'stretch',
  },
  desktopLeftCol: {
    flex: 1,
    minWidth: 0,
  },
  desktopRightCol: {
    flex: 1,
    minWidth: 0,
  },
  desktopPanel: { flex: 1, minWidth: 0 },
  equalPanel: { flex: 1, minHeight: 260 },
  infoPanel: { minHeight: 0 },
  sourceSummary: { marginTop: 12 },
  sourceDivider: { height: 1, backgroundColor: colors.hairlineBorder, marginVertical: 16 },
  sourceText: { color: colors.secondaryText, fontSize: 13, lineHeight: 20, marginTop: 4 },
  gap14: {
    height: 14,
  },
  gap16: {
    height: 16,
  },

  // Status utama
  locationLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primaryText,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusBadgeIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusWord: {
    fontSize: 34,
    fontWeight: '700',
    color: colors.primaryText,
    letterSpacing: -0.8,
  },
  heroLoading: {
    marginTop: 14,
    marginBottom: 6,
    gap: 12,
  },
  summaryText: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    color: colors.primaryText,
  },
  actionBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  actionIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTextCol: {
    flex: 1,
    minWidth: 0,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryText,
  },
  actionDesc: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondaryText,
  },
  freshness: {
    marginTop: 12,
    fontSize: 12,
    lineHeight: 17,
    color: colors.secondaryText,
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
    borderBottomColor: colors.hairlineBorder,
  },
  rowLabel: {
    fontSize: 12.5,
    color: colors.secondaryText,
  },
  rowValue: {
    marginTop: 2,
    fontSize: 16,
    fontWeight: '700',
    color: colors.primaryText,
  },
  rowNote: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    color: colors.secondaryText,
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
    color: colors.primaryText,
  },
  panelSub: {
    marginTop: 3,
    fontSize: 12,
    color: colors.secondaryText,
  },
  ghostPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.hairlineBorderStrong,
    borderRadius: 999,
    paddingHorizontal: 14,
  },
  ghostPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryText,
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
    backgroundColor: colors.surfaceElevated,
    borderRadius: 16,
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: colors.hairlineBorder,
    padding: 16,
  },
  accordionCardExpanded: {
    borderColor: colors.hairlineBorderStrong,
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
    color: colors.primaryText,
  },
  accordionSub: {
    marginTop: 2,
    fontSize: 12,
    color: colors.secondaryText,
  },
  expandedBody: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.hairlineBorder,
    gap: 12,
  },
  techHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondaryText,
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
    color: colors.secondaryText,
  },
  expandedVal: {
    marginTop: 2,
    fontSize: 13,
    color: colors.primaryText,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  expandedNote: {
    backgroundColor: withAlpha(colors.amberGold, 0.09),
    borderWidth: 1,
    borderColor: withAlpha(colors.amberGold, 0.24),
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
    color: colors.secondaryText,
  },
  expandedActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorderStrong,
    borderRadius: 10,
  },
  expandedActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryText,
  },

  // Saran
  adviceHeading: {
    marginBottom: 12,
  },
  adviceHeaderRow: {
    marginBottom: 12,
  },
  adviceList: {
    gap: 10,
  },
  adviceItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.surfaceElevated,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
  },
  adviceIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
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
    color: colors.primaryText,
  },
  adviceDesc: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondaryText,
  },
  adviceCta: {
    marginTop: 14,
    alignSelf: 'flex-start',
    minHeight: 40,
  },
});
