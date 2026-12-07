import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppColors, withAlpha } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
import { NavTabIndex, useFireguard } from '../../../state/FireguardContext';
import { AirQualityScreen } from '../../air_quality/presentation/AirQualityScreen';
import { AlertsScreen } from '../../alerts/presentation/AlertsScreen';
import { HomeScreen } from '../../home/presentation/HomeScreen';
import { MapScreen } from '../../map/presentation/MapScreen';
import { ProfileScreen } from '../../profile/presentation/ProfileScreen';
import { LocationSelectorModal } from './LocationSelectorModal';

const LOGO_SOURCE = require('../../../../assets/logo.png');
const INACTIVE_COLOR = '#6E7681';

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
    refreshAll,
  } = useFireguard();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const isCompactMobile = width < 420;
  const [locationModalVisible, setLocationModalVisible] = useState(false);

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
      icon: 'map-outline',
      activeIcon: 'map',
      label: strings.navMap,
    },
    {
      index: 2,
      icon: 'pulse-outline',
      activeIcon: 'pulse',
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
      icon: 'options-outline',
      activeIcon: 'options',
      label: strings.navProfile,
    },
  ];

  const topTelemetryHeader = (
    <View style={styles.topHeader}>
      <View style={styles.topHeaderLeft}>
        {!isDesktop && (
          <View style={styles.brandGroup}>
            <Image source={LOGO_SOURCE} style={styles.brandLogoMobile} resizeMode="contain" />
            {!isCompactMobile && <Text style={styles.brandText}>FIREGUARD</Text>}
          </View>
        )}

        <TouchableOpacity
          style={styles.regionPill}
          onPress={() => setLocationModalVisible(true)}
          activeOpacity={0.78}
          hitSlop={6}
        >
          <Ionicons name="location-sharp" size={13} color={AppColors.skyCyan} />
          <Text style={styles.regionPillText} numberOfLines={1}>
            {selectedLocation.name}
          </Text>
          <Ionicons name="chevron-down" size={13} color={AppColors.secondaryText} />
        </TouchableOpacity>
      </View>

      <View style={styles.topHeaderRight}>
        <View style={styles.syncPill}>
          <View style={styles.syncDot} />
          <Text style={styles.syncText}>LIVE</Text>
        </View>

        <TouchableOpacity
          style={styles.langToggle}
          onPress={() => setLocale(locale === 'id' ? 'en' : 'id')}
          activeOpacity={0.78}
          hitSlop={6}
        >
          <Text style={styles.langToggleText}>{locale.toUpperCase()}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={() => refreshAll()}
          accessibilityLabel={strings.mapRefresh}
          hitSlop={6}
        >
          <Ionicons name="refresh" size={15} color={AppColors.secondaryText} />
        </TouchableOpacity>
      </View>
    </View>
  );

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
        <View style={styles.sidebar}>
          <View style={styles.sidebarBrand}>
            <Image source={LOGO_SOURCE} style={styles.brandLogoDesktop} resizeMode="contain" />
            <View style={{ flex: 1 }}>
              <Text style={AppTypography.wordmark}>FIREGUARD</Text>
              <Text style={styles.sidebarBrandSub}>
                {strings.isId ? 'TELEMETRI NUSANTARA' : 'INDONESIA TELEMETRY'}
              </Text>
            </View>
          </View>

          <View style={styles.sidebarNavList}>
            {navItems.map((item) => {
              const selected = currentTab === item.index;
              return (
                <TouchableOpacity
                  key={item.index}
                  style={[styles.sidebarNavItem, selected && styles.sidebarNavItemActive]}
                  onPress={() => setCurrentTab(item.index)}
                  activeOpacity={0.78}
                >
                  <Ionicons
                    name={selected ? item.activeIcon : item.icon}
                    size={18}
                    color={selected ? AppColors.emberVermilion : INACTIVE_COLOR}
                  />
                  <Text
                    style={[
                      styles.sidebarNavLabel,
                      selected && styles.sidebarNavLabelActive,
                    ]}
                    numberOfLines={1}
                  >
                    {item.label}
                  </Text>
                  {item.badge !== undefined && item.badge > 0 && (
                    <View style={styles.sidebarBadge}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.sidebarFooter}>
            <Text style={[AppTypography.microLabel, { marginBottom: 8 }]}>
              {strings.isId ? 'BAHASA' : 'LANGUAGE'}
            </Text>
            <View style={styles.langPillRow}>
              {(['id', 'en'] as const).map((code) => {
                const active = locale === code;
                return (
                  <TouchableOpacity
                    key={code}
                    style={[styles.langBtn, active && styles.langBtnActive]}
                    onPress={() => setLocale(code)}
                  >
                    <Text style={[styles.langBtnText, active && styles.langBtnTextActive]}>
                      {code === 'id' ? 'ID' : 'EN'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.desktopContent}>
          {topTelemetryHeader}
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

  return (
    <SafeAreaView style={styles.safeRoot} edges={['top', 'left', 'right']}>
      {topTelemetryHeader}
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
                activeOpacity={0.75}
              >
                <View style={[styles.iconWrap, selected && styles.iconWrapActive]}>
                  <Ionicons
                    name={selected ? item.activeIcon : item.icon}
                    size={20}
                    color={selected ? AppColors.emberVermilion : INACTIVE_COLOR}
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
                      color: selected ? AppColors.primaryText : INACTIVE_COLOR,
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

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
    overflow: 'hidden',
  },
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: AppColors.bgPrimary,
  },
  topHeader: {
    height: 52,
    backgroundColor: AppColors.bgPrimary,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.hairlineBorder,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandLogoMobile: {
    width: 26,
    height: 26,
  },
  brandLogoDesktop: {
    width: 34,
    height: 34,
  },
  brandText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.6,
    color: AppColors.primaryText,
  },
  regionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexShrink: 1,
  },
  regionPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.primaryText,
    flexShrink: 1,
  },
  topHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: withAlpha(AppColors.emerald, 0.12),
    borderWidth: 1,
    borderColor: withAlpha(AppColors.emerald, 0.28),
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: AppColors.emerald,
  },
  syncText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: AppColors.emerald,
  },
  langToggle: {
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  langToggleText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: AppColors.primaryText,
    letterSpacing: 0.6,
  },
  refreshBtn: {
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 6,
    padding: 5,
  },
  sidebar: {
    width: 228,
    backgroundColor: AppColors.bgPrimary,
    borderRightWidth: 1,
    borderRightColor: AppColors.hairlineBorder,
    paddingHorizontal: 12,
    paddingVertical: 16,
    justifyContent: 'space-between',
  },
  sidebarBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.hairlineBorder,
  },
  sidebarBrandIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: AppColors.emberVermilion,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarBrandSub: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: AppColors.secondaryText,
    marginTop: 2,
  },
  sidebarNavList: {
    flex: 1,
    marginTop: 16,
    gap: 4,
  },
  sidebarNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  sidebarNavItemActive: {
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
  },
  sidebarNavLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: AppColors.secondaryText,
  },
  sidebarNavLabelActive: {
    color: AppColors.primaryText,
    fontWeight: '700',
  },
  sidebarBadge: {
    backgroundColor: AppColors.emberVermilion,
    borderRadius: 8,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarFooter: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
  },
  langPillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    backgroundColor: AppColors.surfaceCard,
    alignItems: 'center',
  },
  langBtnActive: {
    borderColor: withAlpha(AppColors.emberVermilion, 0.45),
    backgroundColor: withAlpha(AppColors.emberVermilion, 0.14),
  },
  langBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: AppColors.secondaryText,
    letterSpacing: 0.8,
  },
  langBtnTextActive: {
    color: AppColors.emberVermilion,
  },
  desktopContent: {
    flex: 1,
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
    backgroundColor: AppColors.bgPrimary,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
    paddingBottom: 6,
    paddingHorizontal: 6,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 4,
    flex: 1,
  },
  iconWrap: {
    position: 'relative',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 10,
  },
  iconWrapActive: {
    backgroundColor: withAlpha(AppColors.emberVermilion, 0.14),
  },
  badge: {
    position: 'absolute',
    right: 6,
    top: -2,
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
    marginTop: 2,
    fontSize: 10.5,
  },
});
