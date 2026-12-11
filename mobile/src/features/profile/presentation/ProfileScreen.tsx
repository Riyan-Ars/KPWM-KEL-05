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
import { withAlpha } from '../../../core/theme/colors';
import { useAppTheme, useThemeStyles, type ThemeColors } from '../../../core/theme/AppThemeContext';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { useFireguard } from '../../../state/FireguardContext';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { LocationSelectorModal } from '../../shared/widgets/LocationSelectorModal';
import { StatusBadge } from '../../shared/widgets/StatusBadge';

export const ProfileScreen: React.FC = () => {
  const { colors, typography, mode, toggleMode } = useAppTheme();
  const styles = useThemeStyles(createStyles);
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
      ? colors.emerald
      : backendStatus === 'offline'
        ? colors.amber
        : colors.skyCyan;

  const healthLabel =
    backendStatus === 'online'
      ? isId
        ? 'TERHUBUNG'
        : 'ONLINE'
      : backendStatus === 'offline'
        ? isId
          ? 'TIDAK TERHUBUNG'
          : 'OFFLINE'
        : isId
          ? 'MEMERIKSA'
          : 'CHECKING';

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.containerMax}>
          {/* Backend Health & Sync Status */}
          <SectionHeader
            title={isId ? 'Status data' : 'Data status'}
          />
          <EditorialCard padding={16}>
            <View style={styles.healthRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.healthTitle}>{isId ? 'Server data FIREGUARD' : 'FIREGUARD data server'}</Text>
                <Text style={styles.healthSub}>
                  {backendStatus === 'offline'
                    ? isId
                      ? 'Server tidak terjangkau. Data yang tampil mungkin tidak terbaru.'
                      : 'Server unreachable. Data shown may be out of date.'
                    : isId
                      ? 'Sumber data titik api dan udara'
                      : 'Source of hotspot and air data'}
                </Text>
                <Text style={styles.healthTime}>
                  {strings.updatedLabel}: {DateFormatters.timeAgo(lastUpdatedAt, isId)}
                </Text>
              </View>
              <View style={styles.healthActions}>
                <StatusBadge label={healthLabel} color={healthColor} />
                <TouchableOpacity
                  style={styles.syncBtn}
                  accessibilityRole="button"
                  onPress={() => {
                    checkBackendHealth();
                    refreshAll();
                  }}
                >
                  <Ionicons name="refresh" size={16} color={colors.skyCyan} />
                  <Text style={styles.syncBtnText}>
                    {isId ? 'Segarkan' : 'Refresh'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Monitoring Zone */}
          <SectionHeader title={strings.monitoringZone} />
          <EditorialCard padding={16}>
            <View style={styles.zoneHeader}>
              <View style={{ flex: 1 }}>
                <Text style={typography.titleMedium}>{selectedLocation.name}</Text>
                <Text style={[typography.bodySmall, styles.tabularText]}>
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
                    color={acquiringGps ? colors.tertiaryText : colors.skyCyan}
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
            <Text style={typography.bodySmall}>
              {isId
                ? 'GPS bersifat opsional. Pemantauan seluruh kota di Indonesia tetap aktif tanpa izin lokasi.'
                : 'GPS is optional. Monitoring across all Indonesian cities remains fully functional without location permissions.'}
            </Text>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Alert Radius */}
          <SectionHeader
            title={isId ? 'Radius peringatan' : 'Alert radius'}
          />
          <EditorialCard padding={16}>
            <View style={styles.radiusHeader}>
              <Text style={styles.radiusLabel}>
                {isId ? 'Radius titik api' : 'Hotspot radius'}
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
              minimumTrackTintColor={colors.signalLime}
              maximumTrackTintColor={colors.surfaceElevated}
              thumbTintColor={colors.pureWhite}
              onValueChange={setAlertRadiusKm}
            />
            <Text style={typography.bodySmall}>
              {isId
                ? 'Titik api di luar radius ini tidak dihitung sebagai ancaman terdekat di ringkasan utama.'
                : 'Thermal anomalies beyond this distance are excluded from local proximity risk counts.'}
            </Text>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Language Selection */}
          <SectionHeader title={strings.languageSelect} />
          <EditorialCard padding={16}>
            <View style={styles.langRow}>
              <View style={styles.langLabelRow}>
                <Ionicons name="language" size={18} color={colors.skyCyan} />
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
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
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

          <SectionHeader title={isId ? 'Tampilan' : 'Appearance'} />
          <EditorialCard padding={0}>
            <View style={styles.switchRow}>
              <View style={styles.themeLabelRow}>
                <Ionicons name={mode === 'dark' ? 'moon-outline' : 'sunny-outline'} size={19} color={colors.signalLime} />
                <View style={styles.switchTextCol}>
                  <Text style={styles.switchTitle}>{isId ? 'Mode gelap' : 'Dark mode'}</Text>
                  <Text style={styles.switchSub}>
                    {isId ? 'Gunakan tema gelap FIREGUARD' : 'Use the dark FIREGUARD theme'}
                  </Text>
                </View>
              </View>
              <Switch
                value={mode === 'dark'}
                onValueChange={toggleMode}
                trackColor={{ false: colors.surfaceNested, true: colors.signalLime }}
                thumbColor={colors.pureWhite}
                accessibilityLabel={isId ? 'Ganti mode terang atau gelap' : 'Toggle light or dark mode'}
              />
            </View>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Notification Preferences */}
          <SectionHeader
            title={isId ? 'Notifikasi' : 'Notifications'}
          />
          <EditorialCard padding={0}>
            <View style={styles.switchRow}>
              <View style={styles.switchTextCol}>
                <Text style={styles.switchTitle}>
                  {isId ? 'Peringatan titik api' : 'Fire hotspot alerts'}
                </Text>
                <Text style={styles.switchSub}>
                  {isId
                    ? 'Beri tahu saat titik api berkeyakinan tinggi terdeteksi dalam radius'
                    : 'Notify when high-confidence hotspots appear within radius'}
                </Text>
              </View>
              <Switch
                value={notifyHotspots}
                onValueChange={setNotifyHotspots}
                trackColor={{ false: colors.surfaceElevated, true: colors.signalLime }}
                thumbColor={colors.pureWhite}
              />
            </View>
            <View style={styles.dividerTight} />
            <View style={styles.switchRow}>
              <View style={styles.switchTextCol}>
                <Text style={styles.switchTitle}>
                  {isId ? 'Peringatan udara tidak sehat' : 'Unhealthy air warnings'}
                </Text>
                <Text style={styles.switchSub}>
                  {isId
                    ? 'Beri tahu jika AQI di lokasi pantau melebihi 100 (tidak sehat bagi kelompok sensitif)'
                    : 'Notify when AQI at your location exceeds 100 (unhealthy for sensitive groups)'}
                </Text>
              </View>
              <Switch
                value={notifyAqi}
                onValueChange={setNotifyAqi}
                trackColor={{ false: colors.surfaceElevated, true: colors.signalLime }}
                thumbColor={colors.pureWhite}
              />
            </View>
          </EditorialCard>

          <View style={styles.gap16} />

          {/* Data Sources & Attribution */}
          <SectionHeader title={strings.dataAttribution} />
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
          <SectionHeader title={strings.disclaimerTitle} />
          <EditorialCard padding={16}>
            <Text style={styles.disclaimerHeading}>
              {isId ? 'Pernyataan Satelit' : 'Satellite Thermal Detection'}
            </Text>
            <Text style={[typography.bodySmall, { marginTop: 4 }]}>
              {strings.satelliteDisclaimer}
            </Text>
            <Text style={[styles.disclaimerHeading, { marginTop: 12 }]}>
              {isId ? 'Pernyataan Kualitas Udara' : 'Air Quality Dispersion Model'}
            </Text>
            <Text style={[typography.bodySmall, { marginTop: 4 }]}>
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

const SectionHeader: React.FC<{ title: string }> = ({ title }) => {
  const styles = useThemeStyles(createStyles);
  return <Text style={styles.sectionHeader}>{title}</Text>;
};

const AttributionRow: React.FC<{ title: string; desc: string }> = ({ title, desc }) => {
  const styles = useThemeStyles(createStyles);
  return (
    <View>
      <Text style={styles.attribTitle}>{title}</Text>
      <Text style={styles.attribDesc}>{desc}</Text>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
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
    fontSize: 15,
    fontWeight: '700',
    color: colors.primaryText,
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
    color: colors.primaryText,
  },
  healthSub: {
    marginTop: 2,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.secondaryText,
  },
  healthTime: {
    marginTop: 4,
    fontSize: 12,
    color: colors.secondaryText,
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
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  syncBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.skyCyan,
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
    color: colors.primaryText,
  },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    overflow: 'hidden',
  },
  segmentBtn: {
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
  },
  segmentBtnActive: {
    backgroundColor: colors.signalLime,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.secondaryText,
  },
  segmentTextActive: {
    color: colors.onAccent,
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
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceElevated,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
  },
  changeBtn: {
    backgroundColor: colors.signalLime,
    borderRadius: 999,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  changeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.onAccent,
  },
  divider: {
    height: 1,
    backgroundColor: colors.hairlineBorder,
    marginVertical: 12,
  },
  dividerTight: {
    height: 1,
    backgroundColor: colors.hairlineBorder,
  },
  radiusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  radiusLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryText,
  },
  radiusChip: {
    backgroundColor: withAlpha(colors.emberVermilion, 0.12),
    borderWidth: 1,
    borderColor: withAlpha(colors.emberVermilion, 0.32),
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  radiusChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.emberVermilion,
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
  themeLabelRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchTextCol: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.primaryText,
  },
  switchSub: {
    marginTop: 2,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.secondaryText,
  },
  attribTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.skyCyan,
  },
  attribDesc: {
    marginTop: 2,
    fontSize: 12,
    color: colors.secondaryText,
  },
  disclaimerHeading: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.primaryText,
  },
});
