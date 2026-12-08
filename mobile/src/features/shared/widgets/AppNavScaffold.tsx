import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  LayoutChangeEvent,
  Platform,
  Pressable,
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
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

// Desktop rail geometry: 40px button + 6px gap = 46px stride
const RAIL_BTN_SIZE = 40;
const RAIL_GAP = 6;
const RAIL_STRIDE = RAIL_BTN_SIZE + RAIL_GAP;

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
  const [mobileBarWidth, setMobileBarWidth] = useState(width);

  // Sliding navbar active pill indicator
  const navAnim = useRef(new Animated.Value(currentTab)).current;
  // Screen entrance crossfade + subtle vertical glide
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenTranslateY = useRef(new Animated.Value(0)).current;
  const screenScale = useRef(new Animated.Value(1)).current;
  // Refresh icon spin
  const refreshSpin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Glide active pill with spring physics
    Animated.spring(navAnim, {
      toValue: currentTab,
      damping: 19,
      stiffness: 210,
      mass: 0.85,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();

    // 2. Smooth screen entrance choreography
    screenOpacity.setValue(0.25);
    screenTranslateY.setValue(10);
    screenScale.setValue(0.988);

    Animated.parallel([
      Animated.timing(screenOpacity, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(screenTranslateY, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(screenScale, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [currentTab, navAnim, screenOpacity, screenScale, screenTranslateY]);

  const handleRefreshPress = () => {
    refreshSpin.setValue(0);
    Animated.timing(refreshSpin, {
      toValue: 1,
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
    refreshAll();
  };

  const spinDeg = refreshSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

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

  const renderScreens = () => {
    const activeAnimStyle = {
      opacity: screenOpacity,
      transform: [{ translateY: screenTranslateY }, { scale: screenScale }],
    };

    return (
      <View style={styles.screenArea}>
        <Animated.View
          style={[
            styles.tabPane,
            currentTab === 0 ? activeAnimStyle : styles.hiddenPane,
          ]}
        >
          <HomeScreen />
        </Animated.View>
        <Animated.View
          style={[
            styles.tabPane,
            currentTab === 1 ? activeAnimStyle : styles.hiddenPane,
          ]}
        >
          <MapScreen />
        </Animated.View>
        <Animated.View
          style={[
            styles.tabPane,
            currentTab === 2 ? activeAnimStyle : styles.hiddenPane,
          ]}
        >
          <AirQualityScreen />
        </Animated.View>
        <Animated.View
          style={[
            styles.tabPane,
            currentTab === 3 ? activeAnimStyle : styles.hiddenPane,
          ]}
        >
          <AlertsScreen />
        </Animated.View>
        <Animated.View
          style={[
            styles.tabPane,
            currentTab === 4 ? activeAnimStyle : styles.hiddenPane,
          ]}
        >
          <ProfileScreen />
        </Animated.View>
      </View>
    );
  };

  if (isDesktop) {
    const railIndicatorY = navAnim.interpolate({
      inputRange: [0, 1, 2, 3, 4],
      outputRange: [0, RAIL_STRIDE, RAIL_STRIDE * 2, RAIL_STRIDE * 3, RAIL_STRIDE * 4],
    });

    return (
      <SafeAreaView style={styles.desktopRoot} edges={['top', 'bottom', 'left', 'right']}>
        {/* Slim Haulix Icon Rail with Sliding White Pill */}
        <View style={styles.slimRail}>
          <TactileIconButton
            style={styles.railLogoWrap}
            onPress={() => setCurrentTab(0)}
          >
            <Image source={LOGO_SOURCE} style={styles.railLogo} resizeMode="contain" />
          </TactileIconButton>

          <View style={styles.railTrack}>
            {/* Sliding Active White Circle */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.railSlidingPill,
                { transform: [{ translateY: railIndicatorY }] },
              ]}
            />

            {navItems.map((item) => {
              const selected = currentTab === item.index;
              return (
                <TactileIconButton
                  key={item.index}
                  style={styles.railBtn}
                  onPress={() => setCurrentTab(item.index)}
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
                </TactileIconButton>
              );
            })}
          </View>

          <View style={styles.railFooter}>
            <TactileIconButton
              style={styles.railSmallBtn}
              onPress={() => setLocale(locale === 'id' ? 'en' : 'id')}
            >
              <Text style={styles.railLangText}>{locale.toUpperCase()}</Text>
            </TactileIconButton>
            <TactileIconButton
              style={styles.railSmallBtn}
              onPress={handleRefreshPress}
              accessibilityLabel={strings.mapRefresh}
            >
              <Animated.View style={{ transform: [{ rotate: spinDeg }] }}>
                <Ionicons name="refresh" size={16} color={INACTIVE_ICON} />
              </Animated.View>
            </TactileIconButton>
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

  // Mobile Layout (< 768px) with Horizontal Sliding Pill Indicator
  const horizontalPad = 8;
  const innerBarWidth = Math.max(200, mobileBarWidth - horizontalPad * 2);
  const slotWidth = innerBarWidth / 5;
  const pillWidth = 48;
  const baseLeft = horizontalPad + (slotWidth - pillWidth) / 2;
  const mobileIndicatorX = navAnim.interpolate({
    inputRange: [0, 1, 2, 3, 4],
    outputRange: [
      baseLeft,
      baseLeft + slotWidth,
      baseLeft + slotWidth * 2,
      baseLeft + slotWidth * 3,
      baseLeft + slotWidth * 4,
    ],
  });

  const onMobileBarLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setMobileBarWidth(w);
  };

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
          <TouchableOpacity
            style={styles.mobileSearchBtn}
            onPress={() => setLocationModalVisible(true)}
            hitSlop={6}
            accessibilityLabel={strings.locationSearchPlaceholder}
          >
            <Ionicons name="search-outline" size={15} color={AppColors.secondaryText} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mobileIconChip}
            onPress={() => setLocale(locale === 'id' ? 'en' : 'id')}
            hitSlop={6}
          >
            <Text style={styles.mobileLangText}>{locale.toUpperCase()}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mobileIconChip}
            onPress={handleRefreshPress}
            accessibilityLabel={strings.mapRefresh}
            hitSlop={6}
          >
            <Animated.View style={{ transform: [{ rotate: spinDeg }] }}>
              <Ionicons name="refresh" size={15} color={AppColors.secondaryText} />
            </Animated.View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Mobile Haulix Live KPI Ribbon */}
      <View style={styles.mobileKpiRibbon}>
        <TouchableOpacity
          style={styles.mobileRibbonChip}
          onPress={() => setCurrentTab(1)}
          activeOpacity={0.8}
        >
          <Ionicons name="flame" size={12} color={AppColors.emberVermilion} />
          <Text style={styles.mobileRibbonLabel}>
            {strings.isId ? 'Nasional' : 'National'}
          </Text>
          <Text style={styles.mobileRibbonVal}>{hotspots.length}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.mobileRibbonChip}
          onPress={() => setCurrentTab(1)}
          activeOpacity={0.8}
        >
          <Ionicons
            name="radio-button-on"
            size={12}
            color={withinRadiusCount > 0 ? AppColors.amberGold : AppColors.signalLime}
          />
          <Text style={styles.mobileRibbonLabel}>{Math.round(alertRadiusKm)}km</Text>
          <Text style={styles.mobileRibbonVal}>{withinRadiusCount}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.mobileRibbonChip}
          onPress={() => setCurrentTab(2)}
          activeOpacity={0.8}
        >
          <Ionicons name="pulse" size={12} color={AppColors.signalLime} />
          <Text style={styles.mobileRibbonLabel}>AQI</Text>
          <Text style={styles.mobileRibbonVal}>
            {airQuality ? airQuality.usAqi : '—'}
          </Text>
        </TouchableOpacity>

        {weather && (
          <View style={styles.mobileRibbonChip}>
            <Ionicons name="thermometer-outline" size={12} color={AppColors.amberGold} />
            <Text style={styles.mobileRibbonVal}>{weather.temperature.toFixed(1)}°</Text>
          </View>
        )}
      </View>

      {renderScreens()}

      <SafeAreaView edges={['bottom']} style={styles.bottomBarSafe}>
        <View style={styles.bottomBar} onLayout={onMobileBarLayout}>
          {/* Sliding Active White Pill */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.mobileSlidingPill,
              {
                width: pillWidth,
                transform: [{ translateX: mobileIndicatorX }],
              },
            ]}
          />

          {navItems.map((item) => {
            const selected = currentTab === item.index;
            return (
              <TactileIconButton
                key={item.index}
                style={styles.navItem}
                onPress={() => setCurrentTab(item.index)}
              >
                <View style={styles.iconWrap}>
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
              </TactileIconButton>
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

const TactileIconButton: React.FC<{
  children: React.ReactNode;
  onPress: () => void;
  style?: object;
  accessibilityLabel?: string;
}> = ({ children, onPress, style, accessibilityLabel }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.9,
      damping: 15,
      stiffness: 300,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      damping: 14,
      stiffness: 260,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityLabel={accessibilityLabel}
      style={style}
    >
      <Animated.View style={[styles.tactileInner, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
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
  tactileInner: {
    alignItems: 'center',
    justifyContent: 'center',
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
    gap: RAIL_GAP,
    alignItems: 'center',
    position: 'relative',
  },
  railSlidingPill: {
    position: 'absolute',
    top: 5,
    left: 5,
    width: RAIL_BTN_SIZE,
    height: RAIL_BTN_SIZE,
    borderRadius: RAIL_BTN_SIZE / 2,
    backgroundColor: AppColors.pureWhite,
  },
  railBtn: {
    width: RAIL_BTN_SIZE,
    height: RAIL_BTN_SIZE,
    borderRadius: RAIL_BTN_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  railBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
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
  mobileSearchBtn: {
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileKpiRibbon: {
    backgroundColor: '#0E1013',
    borderBottomWidth: 1,
    borderBottomColor: AppColors.hairlineBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  mobileRibbonChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 5,
  },
  mobileRibbonLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: AppColors.secondaryText,
  },
  mobileRibbonVal: {
    fontSize: 11,
    fontWeight: '700',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  mobileIconChip: {
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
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
    paddingTop: 8,
    paddingBottom: 6,
    paddingHorizontal: 8,
    position: 'relative',
  },
  mobileSlidingPill: {
    position: 'absolute',
    top: 8,
    left: 0,
    height: 30,
    borderRadius: 15,
    backgroundColor: AppColors.pureWhite,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    flex: 1,
  },
  iconWrap: {
    position: 'relative',
    width: 48,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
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
