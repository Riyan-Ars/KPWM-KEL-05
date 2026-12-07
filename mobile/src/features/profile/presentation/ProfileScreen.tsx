import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppConfig } from '../../../core/config/appConfig';
import { AppColors, withAlpha } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { useFireguard } from '../../../state/FireguardContext';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { LocationSelectorModal } from '../../shared/widgets/LocationSelectorModal';
import { StatusBadge } from '../../shared/widgets/StatusBadge';

export const ProfileScreen: React.FC = () => {
  const {
    locale,
    setLocale,
    strings,
    selectedLocation,
    selectLocation,
    selectGpsLocation,
    alertRadiusKm,
    setAlertRadiusKm,
    notifyHotspots,
    setNotifyHotspots,
    notifyAqi,
    setNotifyAqi,
    lastUpdatedAt,
    refreshAll,
  } = useFireguard();

  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [acquiringGps, setAcquiringGps] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>(
    'checking',
  );
  const isId = strings.isId;

  const checkBackendHealth = async () => {
    setBackendStatus('checking');
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(`${AppConfig.defaultBaseUrl}/health`, {
        signal: controller.signal,
      });
      clearTimeout(t);
      setBackendStatus(res.ok ? 'online' : 'offline');
    } catch {
      setBackendStatus('offline');
    }
  };

  useEffect(() => {
    checkBackendHealth();
  }, []);

  const handleGpsLocation = async () => {
    setAcquiringGps(true);
    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        Alert.alert(
          'GPS',
          isId
            ? 'Layanan lokasi (GPS) tidak aktif. Silakan aktifkan GPS.'
            : 'Location services are disabled. Please enable GPS.',
        );
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'GPS',
          isId
            ? 'Izin GPS ditolak. Anda tetap dapat memilih lokasi manual di bawah.'
            : 'GPS permission denied. You can still select locations manually below.',
        );
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      selectGpsLocation(
        pos.coords.latitude,
        pos.coords.longitude,
        isId ? 'Lokasi GPS Saya' : 'My GPS Location',
      );

      Alert.alert(
        'FIREGUARD',
        isId
          ? 'Lokasi berhasil diperbarui dari sensor GPS.'
          : 'Location updated successfully from GPS.',
      );
    } catch (err) {
      Alert.alert(
        'GPS',
        isId
          ? `Gagal mendeteksi koordinat GPS (${String(err)}).`
          : `Failed to acquire GPS coordinates (${String(err)}).`,
      );
    } finally {
      setAcquiringGps(false);
    }
  };

  const healthColor =
    backendStatus === 'online'
      ? AppColors.emerald
      : backendStatus === 'offline'
        ? AppColors.amber
        : AppColors.skyCyan;

  const healthLabel =
    backendStatus === 'online'
      ? isId
        ? 'TERHUBUNG'
        : 'ONLINE'
      : backendStatus === 'offline'
        ? isId
          ? 'FALLBACK LOKAL'
          : 'FALLBACK'
        : isId
          ? 'MEMERIKSA'
          : 'CHECKING';

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.containerMax}>
          {/* Backend Health & Sync Status */}
          <SectionHeader
            title={isId ? 'STATUS GATEWAY & SINKRONISASI' : 'BACKEND HEALTH & SYNC'}
          />
          <EditorialCard padding={16}>
            <View style={styles.healthRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.healthTitle}>FIREGUARD Gateway API</Text>
                <Text style={styles.healthSub} numberOfLines={1}>
                  {AppConfig.defaultBaseUrl}
                </Text>
                <Text style={styles.healthTime}>
                  {strings.updatedLabel}: {DateFormatters.timeAgo(lastUpdatedAt, isId)}
                </Text>
              </View>
              <View style={styles.healthActions}>
                <StatusBadge label={healthLabel} color={healthColor} />
                <TouchableOpacity
                  style={styles.syncBtn}
                  onPress={() => {
                    checkBackendHealth();
                    refreshAll();
                  }}
                >
                  <Ionicons name="refresh" size={14} color={AppColors.skyCyan} />
                  <Text style={styles.syncBtnText}>
                    {isId ? 'Uji & Segarkan' : 'Check & Sync'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Monitoring Zone */}
          <SectionHeader title={strings.monitoringZone.toUpperCase()} />
          <EditorialCard padding={16}>
            <View style={styles.zoneHeader}>
              <View style={{ flex: 1 }}>
                <Text style={AppTypography.titleMedium}>{selectedLocation.name}</Text>
                <Text style={[AppTypography.bodySmall, styles.tabularText]}>
                  {selectedLocation.region} • {selectedLocation.latitude.toFixed(4)}°,{' '}
                  {selectedLocation.longitude.toFixed(4)}°
                </Text>
              </View>
              <View style={styles.zoneActions}>
                <TouchableOpacity
                  onPress={handleGpsLocation}
                  disabled={acquiringGps}
                  style={styles.gpsBtn}
                  accessibilityLabel={strings.gpsLocation}
                >
                  <Ionicons
                    name="locate"
                    size={18}
                    color={acquiringGps ? AppColors.tertiaryText : AppColors.skyCyan}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.changeBtn}
                  onPress={() => setLocationModalVisible(true)}
                >
                  <Text style={styles.changeBtnText}>{isId ? 'Ubah Kota' : 'Change'}</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.divider} />
            <Text style={AppTypography.bodySmall}>
              {isId
                ? 'GPS bersifat opsional. Pemantauan seluruh kota di Indonesia tetap aktif tanpa izin lokasi.'
                : 'GPS is optional. Monitoring across all Indonesian cities remains fully functional without location permissions.'}
            </Text>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Alert Radius */}
          <SectionHeader
            title={isId ? 'RADIUS DETEKSI PERINGATAN' : 'ALERT DETECTION RADIUS'}
          />
          <EditorialCard padding={16}>
            <View style={styles.radiusHeader}>
              <Text style={styles.radiusLabel}>
                {isId ? 'Radius Anomali Termal' : 'Thermal Anomaly Radius'}
              </Text>
              <View style={styles.radiusChip}>
                <Text style={styles.radiusChipText}>{Math.round(alertRadiusKm)} km</Text>
              </View>
            </View>
            <Slider
              style={{ width: '100%', height: 40 }}
              minimumValue={15}
              maximumValue={150}
              step={15}
              value={alertRadiusKm}
              minimumTrackTintColor={AppColors.emberVermilion}
              maximumTrackTintColor={AppColors.surfaceElevated}
              thumbTintColor={AppColors.emberVermilion}
              onValueChange={setAlertRadiusKm}
            />
            <Text style={AppTypography.bodySmall}>
              {isId
                ? 'Titik panas di luar radius ini tidak dihitung sebagai ancaman terdekat di ringkasan utama.'
                : 'Thermal anomalies beyond this distance are excluded from local proximity risk counts.'}
            </Text>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Language Selection */}
          <SectionHeader title={strings.languageSelect.toUpperCase()} />
          <EditorialCard padding={16}>
            <View style={styles.langRow}>
              <View style={styles.langLabelRow}>
                <Ionicons name="language" size={18} color={AppColors.skyCyan} />
                <Text style={styles.langTitle}>
                  {locale === 'id' ? 'Bahasa Indonesia (Default)' : 'English (US)'}
                </Text>
              </View>
              <View style={styles.segmentWrap}>
                {(['id', 'en'] as const).map((code) => {
                  const active = locale === code;
                  return (
                    <TouchableOpacity
                      key={code}
                      style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                      onPress={() => setLocale(code)}
                    >
                      <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                        {code.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Notification Preferences */}
          <SectionHeader
            title={isId ? 'PREFERENSI NOTIFIKASI' : 'NOTIFICATION PREFERENCES'}
          />
          <EditorialCard padding={0}>
            <View style={styles.switchRow}>
              <View style={styles.switchTextCol}>
                <Text style={styles.switchTitle}>
                  {isId ? 'Peringatan Titik Api Aktif' : 'Thermal Hotspot Alerts'}
                </Text>
                <Text style={styles.switchSub}>
                  {isId
                    ? 'Beri tahu ketika anomali berkeyakinan tinggi terdeteksi dalam radius'
                    : 'Notify when high-confidence anomalies appear within radius'}
                </Text>
              </View>
              <Switch
                value={notifyHotspots}
                onValueChange={setNotifyHotspots}
                trackColor={{ false: AppColors.surfaceElevated, true: AppColors.emberVermilion }}
                thumbColor={AppColors.pureWhite}
              />
            </View>
            <View style={styles.dividerTight} />
            <View style={styles.switchRow}>
              <View style={styles.switchTextCol}>
                <Text style={styles.switchTitle}>
                  {isId ? 'Peringatan Udara Tidak Sehat' : 'Unhealthy Air Quality Warnings'}
                </Text>
                <Text style={styles.switchSub}>
                  {isId
                    ? 'Beri tahu jika indeks AQI melampaui ambang batas 100 di zona pantau'
                    : 'Notify when US EPA AQI exceeds 100 in the selected basin'}
                </Text>
              </View>
              <Switch
                value={notifyAqi}
                onValueChange={setNotifyAqi}
                trackColor={{ false: AppColors.surfaceElevated, true: AppColors.emberVermilion }}
                thumbColor={AppColors.pureWhite}
              />
            </View>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Data Sources & Attribution */}
          <SectionHeader title={strings.dataAttribution.toUpperCase()} />
          <EditorialCard padding={16}>
            <AttributionRow
              title="NASA FIRMS"
              desc="VIIRS NOAA-20 / NOAA-21 / Suomi-NPP (375m) & MODIS (1km)"
            />
            <View style={styles.divider} />
            <AttributionRow
              title="Open-Meteo Air Quality & Weather"
              desc="CAMS (ECMWF) & GFS Atmospheric Chemistry Modeling"
            />
            <View style={styles.divider} />
            <AttributionRow
              title="OpenStreetMap"
              desc="Cartographic Basemap Attribution"
            />
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Scientific Disclaimers */}
          <SectionHeader title={strings.disclaimerTitle.toUpperCase()} />
          <EditorialCard padding={16}>
            <Text style={styles.disclaimerHeading}>
              {isId ? 'Pernyataan Satelit' : 'Satellite Thermal Detection'}
            </Text>
            <Text style={[AppTypography.bodySmall, { marginTop: 4 }]}>
              {strings.satelliteDisclaimer}
            </Text>
            <Text style={[styles.disclaimerHeading, { marginTop: 12 }]}>
              {isId ? 'Pernyataan Kualitas Udara' : 'Air Quality Dispersion Model'}
            </Text>
            <Text style={[AppTypography.bodySmall, { marginTop: 4 }]}>
              {strings.airQualityDisclaimer}
            </Text>
          </EditorialCard>

          <View style={{ height: 24 }} />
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

const SectionHeader: React.FC<{ title: string }> = ({ title }) => (
  <Text style={styles.sectionHeader}>{title}</Text>
);

const AttributionRow: React.FC<{ title: string; desc: string }> = ({ title, desc }) => (
  <View>
    <Text style={styles.attribTitle}>{title}</Text>
    <Text style={styles.attribDesc}>{desc}</Text>
  </View>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
  },
  containerMax: {
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
  },
  scrollContent: {
    padding: 16,
  },
  gap16: {
    height: 16,
  },
  sectionHeader: {
    fontSize: 10.5,
    fontWeight: '700',
    color: AppColors.secondaryText,
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  healthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },
  healthTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  healthSub: {
    marginTop: 2,
    fontSize: 11.5,
    color: AppColors.skyCyan,
    fontVariant: ['tabular-nums'],
  },
  healthTime: {
    marginTop: 4,
    fontSize: 11,
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  healthActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  syncBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: AppColors.skyCyan,
  },
  tabularText: {
    fontVariant: ['tabular-nums'],
  },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  langLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  langTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    overflow: 'hidden',
  },
  segmentBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: AppColors.surfaceElevated,
  },
  segmentBtnActive: {
    backgroundColor: AppColors.emberVermilion,
  },
  segmentText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: AppColors.secondaryText,
  },
  segmentTextActive: {
    color: AppColors.pureWhite,
  },
  zoneHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  zoneActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gpsBtn: {
    padding: 7,
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
  },
  changeBtn: {
    borderWidth: 1,
    borderColor: withAlpha(AppColors.emberVermilion, 0.45),
    backgroundColor: withAlpha(AppColors.emberVermilion, 0.12),
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  changeBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: AppColors.emberVermilion,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.hairlineBorder,
    marginVertical: 12,
  },
  dividerTight: {
    height: 1,
    backgroundColor: AppColors.hairlineBorder,
  },
  radiusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  radiusLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  radiusChip: {
    backgroundColor: withAlpha(AppColors.emberVermilion, 0.12),
    borderWidth: 1,
    borderColor: withAlpha(AppColors.emberVermilion, 0.32),
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  radiusChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: AppColors.emberVermilion,
    fontVariant: ['tabular-nums'],
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  switchTextCol: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  switchSub: {
    marginTop: 2,
    fontSize: 11.5,
    color: AppColors.secondaryText,
  },
  attribTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: AppColors.skyCyan,
  },
  attribDesc: {
    marginTop: 2,
    fontSize: 11.5,
    color: AppColors.secondaryText,
  },
  disclaimerHeading: {
    fontSize: 12.5,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
});
