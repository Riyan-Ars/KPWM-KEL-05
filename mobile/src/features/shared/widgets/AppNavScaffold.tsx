import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppColors } from '../../../core/theme/colors';
import { NavTabIndex, useFireguard } from '../../../state/FireguardContext';
import { AirQualityScreen } from '../../air_quality/presentation/AirQualityScreen';
import { AlertsScreen } from '../../alerts/presentation/AlertsScreen';
import { HomeScreen } from '../../home/presentation/HomeScreen';
import { MapScreen } from '../../map/presentation/MapScreen';
import { ProfileScreen } from '../../profile/presentation/ProfileScreen';
import { LocationSelectorModal } from './LocationSelectorModal';

const LOGO_SOURCE = require('../../../../assets/logo.png');
const INACTIVE_ICON = '#8E95A2';

export const AppNavScaffold: React.FC = () => {
  const {
    currentTab,
    setCurrentTab,
    strings,
    unreadAlertsCount,
    locale,
    setLocale,
    selectedLocation,
    selectLocation,
    hotspots,
    alertRadiusKm,
    airQuality,
    weather,
    refreshAll,
  } = useFireguard();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const isWideDesktop = width >= 1060;
  const [locationModalVisible, setLocationModalVisible] = useState(false);

  const withinRadiusCount = useMemo(
    () => hotspots.filter((h) => (h.distanceKm ?? 9999) <= alertRadiusKm).length,
    [hotspots, alertRadiusKm],
  );

  const navItems: Array<{
    index: NavTabIndex;
    icon: React.ComponentProps<typeof Ionicons>['name'];
    activeIcon: React.ComponentProps<typeof Ionicons>['name'];
    label: string;
    badge?: number;
  }> = [
    {
      index: 0,
      icon: 'grid-outline',
      activeIcon: 'grid',
      label: strings.navOverview,
    },
    {
      index: 1,
      icon: 'compass-outline',
      activeIcon: 'compass',
      label: strings.navMap,
    },
    {
      index: 2,
      icon: 'speedometer-outline',
      activeIcon: 'speedometer',
      label: strings.navAirQuality,
    },
    {
      index: 3,
      icon: 'notifications-outline',
      activeIcon: 'notifications',
      label: strings.navAlerts,
      badge: unreadAlertsCount,
    },
    {
      index: 4,
      icon: 'settings-outline',
      activeIcon: 'settings',
      label: strings.navProfile,
    },
  ];

  const renderScreens = () => (
    <View style={styles.screenArea}>
      <View style={[styles.tabPane, currentTab !== 0 && styles.hiddenPane]}>
        <HomeScreen />
      </View>
      <View style={[styles.tabPane, currentTab !== 1 && styles.hiddenPane]}>
        <MapScreen />
      </View>
      <View style={[styles.tabPane, currentTab !== 2 && styles.hiddenPane]}>
        <AirQualityScreen />
      </View>
      <View style={[styles.tabPane, currentTab !== 3 && styles.hiddenPane]}>
        <AlertsScreen />
      </View>
      <View style={[styles.tabPane, currentTab !== 4 && styles.hiddenPane]}>
        <ProfileScreen />
      </View>
    </View>
  );

  if (isDesktop) {
    return (
      <SafeAreaView style={styles.desktopRoot} edges={['top', 'bottom', 'left', 'right']}>
        {/* Slim Haulix Icon Rail */}
        <View style={styles.slimRail}>
          <TouchableOpacity
            style={styles.railLogoWrap}
            onPress={() => setCurrentTab(0)}
            activeOpacity={0.8}
          >
            <Image source={LOGO_SOURCE} style={styles.railLogo} resizeMode="contain" />
          </TouchableOpacity>

          <View style={styles.railTrack}>
            {navItems.map((item) => {
              const selected = currentTab === item.index;
              return (
                <TouchableOpacity
                  key={item.index}
                  style={[styles.railBtn, selected && styles.railBtnActive]}
                  onPress={() => setCurrentTab(item.index)}
                  activeOpacity={0.8}
                  accessibilityLabel={item.label}
                >
                  <Ionicons
                    name={selected ? item.activeIcon : item.icon}
                    size={19}
                    color={selected ? AppColors.inkDark : INACTIVE_ICON}
                  />
                  {item.badge !== undefined && item.badge > 0 && (
                    <View style={styles.railBadge}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.railFooter}>
            <TouchableOpacity
              style={styles.railSmallBtn}
              onPress={() => setLocale(locale === 'id' ? 'en' : 'id')}
              activeOpacity={0.78}
            >
              <Text style={styles.railLangText}>{locale.toUpperCase()}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.railSmallBtn}
              onPress={() => refreshAll()}
              accessibilityLabel={strings.mapRefresh}
            >
              <Ionicons name="refresh" size={16} color={INACTIVE_ICON} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Workspace with Top KPI Telemetry Strip */}
        <View style={styles.desktopMain}>
          <View style={styles.kpiTopBar}>
            <View style={styles.kpiChipsRow}>
              <KpiChip
                icon="flame"
                iconColor={AppColors.emberVermilion}
                label={strings.isId ? 'Nasional' : 'National'}
                value={String(hotspots.length)}
              />
              <KpiChip
                icon="radio-button-on"
                iconColor={withinRadiusCount > 0 ? AppColors.amberGold : AppColors.signalLime}
                label={`${Math.round(alertRadiusKm)}km`}
                value={String(withinRadiusCount)}
              />
              <KpiChip
                icon="pulse"
                iconColor={AppColors.signalLime}
                label="US AQI"
                value={airQuality ? String(airQuality.usAqi) : '—'}
              />
              {isWideDesktop && weather && (
                <KpiChip
                  icon="thermometer-outline"
                  iconColor={AppColors.amberGold}
                  label={strings.isId ? 'Suhu' : 'Temp'}
                  value={`${weather.temperature.toFixed(1)}°C`}
                />
              )}
            </View>

            <View style={styles.kpiRightRow}>
              <TouchableOpacity
                style={styles.searchPill}
                onPress={() => setLocationModalVisible(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="search-outline" size={14} color={AppColors.secondaryText} />
                <Text style={styles.searchPillText} numberOfLines={1}>
                  {strings.locationSearchPlaceholder}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.activeRegionPill}
                onPress={() => setLocationModalVisible(true)}
                activeOpacity={0.8}
              >
                <View style={styles.onlineDot} />
                <Text style={styles.activeRegionText} numberOfLines={1}>
                  {selectedLocation.name}, {selectedLocation.region}
                </Text>
                <Ionicons name="chevron-down" size={13} color={AppColors.secondaryText} />
              </TouchableOpacity>
            </View>
          </View>

          {renderScreens()}
        </View>

        <LocationSelectorModal
          visible={locationModalVisible}
          onClose={() => setLocationModalVisible(false)}
          selectedId={selectedLocation.id}
          onSelect={selectLocation}
        />
      </SafeAreaView>
    );
  }

  // Mobile Layout (< 768px)
  return (
    <SafeAreaView style={styles.safeRoot} edges={['top', 'left', 'right']}>
      <View style={styles.mobileTopBar}>
        <View style={styles.mobileTopLeft}>
          <Image source={LOGO_SOURCE} style={styles.brandLogoMobile} resizeMode="contain" />
          <TouchableOpacity
            style={styles.mobileRegionPill}
            onPress={() => setLocationModalVisible(true)}
            activeOpacity={0.8}
            hitSlop={6}
          >
            <View style={styles.onlineDot} />
            <Text style={styles.mobileRegionText} numberOfLines={1}>
              {selectedLocation.name}
            </Text>
            <Ionicons name="chevron-down" size={13} color={AppColors.secondaryText} />
          </TouchableOpacity>
        </View>

        <View style={styles.mobileTopRight}>
          {airQuality && (
            <TouchableOpacity
              style={styles.mobileMiniKpi}
              onPress={() => setCurrentTab(2)}
              activeOpacity={0.8}
            >
              <Text style={styles.mobileMiniKpiLabel}>AQI</Text>
              <Text style={styles.mobileMiniKpiVal}>{airQuality.usAqi}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.mobileIconChip}
            onPress={() => setLocale(locale === 'id' ? 'en' : 'id')}
            hitSlop={6}
          >
            <Text style={styles.mobileLangText}>{locale.toUpperCase()}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mobileIconChip}
            onPress={() => refreshAll()}
            accessibilityLabel={strings.mapRefresh}
            hitSlop={6}
          >
            <Ionicons name="refresh" size={15} color={AppColors.secondaryText} />
          </TouchableOpacity>
        </View>
      </View>

      {renderScreens()}

      <SafeAreaView edges={['bottom']} style={styles.bottomBarSafe}>
        <View style={styles.bottomBar}>
          {navItems.map((item) => {
            const selected = currentTab === item.index;
            return (
              <TouchableOpacity
                key={item.index}
                style={styles.navItem}
                onPress={() => setCurrentTab(item.index)}
                activeOpacity={0.78}
              >
                <View style={[styles.iconWrap, selected && styles.iconWrapActive]}>
                  <Ionicons
                    name={selected ? item.activeIcon : item.icon}
                    size={19}
                    color={selected ? AppColors.inkDark : INACTIVE_ICON}
                  />
                  {item.badge !== undefined && item.badge > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color: selected ? AppColors.pureWhite : INACTIVE_ICON,
                      fontWeight: selected ? '600' : '500',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>

      <LocationSelectorModal
        visible={locationModalVisible}
        onClose={() => setLocationModalVisible(false)}
        selectedId={selectedLocation.id}
        onSelect={selectLocation}
      />
    </SafeAreaView>
  );
};

const KpiChip: React.FC<{
  icon: React.ComponentProps<typeof Ionicons>['name'];
  iconColor: string;
  label: string;
  value: string;
}> = ({ icon, iconColor, label, value }) => (
  <View style={styles.kpiChip}>
    <Ionicons name={icon} size={13} color={iconColor} />
    <Text style={styles.kpiChipLabel}>{label}:</Text>
    <Text style={styles.kpiChipVal}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
    backgroundColor: AppColors.bgCanvas,
    overflow: 'hidden',
  },
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: AppColors.bgCanvas,
  },
  slimRail: {
    width: 68,
    backgroundColor: AppColors.bgCanvas,
    borderRightWidth: 1,
    borderRightColor: AppColors.hairlineBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  railLogoWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLogo: {
    width: 28,
    height: 28,
  },
  railTrack: {
    backgroundColor: AppColors.surfaceCard,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    padding: 5,
    gap: 6,
    alignItems: 'center',
  },
  railBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  railBtnActive: {
    backgroundColor: AppColors.pureWhite,
  },
  railBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: AppColors.emberVermilion,
    borderRadius: 7,
    minWidth: 14,
    height: 14,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railFooter: {
    gap: 8,
    alignItems: 'center',
  },
  railSmallBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLangText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: AppColors.primaryText,
    letterSpacing: 0.5,
  },
  desktopMain: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
  },
  kpiTopBar: {
    height: 56,
    backgroundColor: AppColors.bgCanvas,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.hairlineBorder,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  kpiChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  kpiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  kpiChipLabel: {
    fontSize: 11.5,
    color: AppColors.secondaryText,
    fontWeight: '500',
  },
  kpiChipVal: {
    fontSize: 12,
    color: AppColors.primaryText,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  kpiRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minWidth: 180,
  },
  searchPillText: {
    fontSize: 12,
    color: AppColors.tertiaryText,
  },
  activeRegionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: AppColors.signalLime,
  },
  activeRegionText: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.primaryText,
    maxWidth: 180,
  },
  mobileTopBar: {
    height: 54,
    backgroundColor: AppColors.bgCanvas,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.hairlineBorder,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mobileTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
    minWidth: 0,
  },
  brandLogoMobile: {
    width: 28,
    height: 28,
  },
  mobileRegionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorderStrong,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  mobileRegionText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: AppColors.primaryText,
    flexShrink: 1,
  },
  mobileTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobileMiniKpi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  mobileMiniKpiLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  mobileMiniKpiVal: {
    fontSize: 11.5,
    fontWeight: '800',
    color: AppColors.signalLime,
    fontVariant: ['tabular-nums'],
  },
  mobileIconChip: {
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileLangText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: AppColors.primaryText,
  },
  screenArea: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
    position: 'relative',
  },
  tabPane: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  hiddenPane: {
    display: 'none',
  },
  bottomBarSafe: {
    backgroundColor: AppColors.bgCanvas,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 7,
    paddingBottom: 5,
    paddingHorizontal: 6,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
    paddingVertical: 3,
    flex: 1,
  },
  iconWrap: {
    position: 'relative',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 14,
  },
  iconWrapActive: {
    backgroundColor: AppColors.pureWhite,
  },
  badge: {
    position: 'absolute',
    right: 4,
    top: -3,
    backgroundColor: AppColors.emberVermilion,
    borderRadius: 7,
    minWidth: 14,
    height: 14,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: AppColors.pureWhite,
    fontSize: 9,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  navLabel: {
    marginTop: 3,
    fontSize: 10,
  },
});
