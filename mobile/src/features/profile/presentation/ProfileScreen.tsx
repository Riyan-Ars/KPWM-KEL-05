import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import * as Location from 'expo-location';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppConstants } from '../../../core/constants/appConstants';
import { AppColors } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
import { useFireguard } from '../../../state/FireguardContext';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { LocationSelectorModal } from '../../shared/widgets/LocationSelectorModal';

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
  } = useFireguard();

  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [acquiringGps, setAcquiringGps] = useState(false);
  const isId = strings.isId;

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

  return (
    <View style={styles.root}>
      {/* AppBar */}
      <View style={styles.appBar}>
        <View style={styles.containerMax}>
          <Text style={styles.appBarTitle}>{strings.settingsTitle.toUpperCase()}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.containerMax}>
        {/* Language Selection */}
        <SectionHeader title={strings.languageSelect.toUpperCase()} />
        <EditorialCard padding={16}>
          <View style={styles.langRow}>
            <View style={styles.langLabelRow}>
              <Ionicons name="language" size={20} color={AppColors.primaryForest} />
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

        <View style={styles.gap20} />

        {/* Monitoring Zone */}
        <SectionHeader title={strings.monitoringZone.toUpperCase()} />
        <EditorialCard padding={16}>
          <View style={styles.zoneHeader}>
            <View style={{ flex: 1 }}>
              <Text style={AppTypography.titleMedium}>{selectedLocation.name}</Text>
              <Text style={AppTypography.bodySmall}>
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
                  size={20}
                  color={acquiringGps ? AppColors.secondaryText : AppColors.primaryForest}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.changeBtn}
                onPress={() => setLocationModalVisible(true)}
              >
                <Text style={styles.changeBtnText}>{isId ? 'Ubah' : 'Change'}</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.divider} />
          <Text style={AppTypography.bodySmall}>
            {isId
              ? 'GPS bersifat opsional. Eksplorasi peta global dan pemantauan regional tetap berfungsi penuh tanpa izin lokasi.'
              : 'GPS is optional. Worldwide map exploration and regional monitoring remain fully functional without location permissions.'}
          </Text>
        </EditorialCard>

        <View style={styles.gap20} />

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
            minimumTrackTintColor={AppColors.primaryForest}
            maximumTrackTintColor="#D3D8D4"
            thumbTintColor={AppColors.primaryForest}
            onValueChange={setAlertRadiusKm}
          />
          <Text style={AppTypography.bodySmall}>
            {isId
              ? 'Anomali termal di luar jarak ini dari titik referensi akan dikecualikan dari umpan peringatan prioritas.'
              : 'Anomalies beyond this distance from your reference point are excluded from primary alert feeds.'}
          </Text>
        </EditorialCard>

        <View style={styles.gap20} />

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
              trackColor={{ false: '#3A4554', true: AppColors.primaryForest }}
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
              trackColor={{ false: '#3A4554', true: AppColors.primaryForest }}
              thumbColor={AppColors.pureWhite}
            />
          </View>
        </EditorialCard>

        <View style={styles.gap20} />

        {/* Data Sources & Attribution */}
        <SectionHeader title={strings.dataAttribution.toUpperCase()} />
        <EditorialCard padding={16}>
          <AttributionRow
            title="NASA FIRMS"
            desc="VIIRS (375m) & MODIS Active Fire / Thermal Anomaly Data"
          />
          <View style={styles.divider} />
          <AttributionRow
            title="Open-Meteo Air Quality"
            desc="CAMS (ECMWF) & GFS Atmospheric Chemistry Modeling"
          />
          <View style={styles.divider} />
          <AttributionRow
            title="OpenStreetMap"
            desc="Cartographic Basemap & Geocoding Attribution"
          />
        </EditorialCard>

        <View style={styles.gap20} />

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
    backgroundColor: AppColors.warmOffWhite,
  },
  appBar: {
    backgroundColor: AppColors.barBg,
    paddingHorizontal: 18,
    paddingVertical: 15,
  },
  containerMax: {
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
  },
  appBarTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: AppColors.pureWhite,
  },
  scrollContent: {
    padding: 18,
  },
  gap20: {
    height: 20,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: AppColors.secondaryText,
    letterSpacing: 1.2,
    marginBottom: 8,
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
    fontSize: 14,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AppColors.borderSubtle,
    overflow: 'hidden',
  },
  segmentBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: AppColors.cardBg,
  },
  segmentBtnActive: {
    backgroundColor: AppColors.primaryForest,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppColors.primaryText,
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
    padding: 6,
  },
  changeBtn: {
    borderWidth: 1.2,
    borderColor: AppColors.primaryForest,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  changeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.primaryForest,
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.dividerColor,
    marginVertical: 10,
  },
  dividerTight: {
    height: 1,
    backgroundColor: AppColors.dividerColor,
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
    backgroundColor: AppColors.forestSurface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  radiusChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: AppColors.primaryForest,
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
    fontSize: 13,
    fontWeight: '600',
    color: AppColors.primaryText,
  },
  switchSub: {
    marginTop: 2,
    fontSize: 11,
    color: AppColors.secondaryText,
  },
  attribTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: AppColors.primaryForest,
  },
  attribDesc: {
    marginTop: 2,
    fontSize: 11,
    color: AppColors.secondaryText,
  },
  disclaimerHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
});
