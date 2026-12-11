import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { useAppTheme, useThemeStyles, type ThemeColors } from '../../../core/theme/AppThemeContext';
import { getAqiCategoryColor, getAqiCategoryLabel } from '../../air_quality/data/airQualityModel';
import { NavTabIndex, useFireguard } from '../../../state/FireguardContext';
import { AirQualityScreen } from '../../air_quality/presentation/AirQualityScreen';
import { AlertsScreen } from '../../alerts/presentation/AlertsScreen';
import { HomeScreen } from '../../home/presentation/HomeScreen';
import { MapScreen } from '../../map/presentation/MapScreen';
import { ProfileScreen } from '../../profile/presentation/ProfileScreen';
import { LocationSelectorModal } from './LocationSelectorModal';

const LOGO_SOURCE = require('../../../../assets/logo.png');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

// Desktop rail geometry: 40px button + 6px gap = 46px stride
const RAIL_BTN_SIZE = 40;
const RAIL_GAP = 6;
const RAIL_STRIDE = RAIL_BTN_SIZE + RAIL_GAP;

export const AppNavScaffold: React.FC = () => {
  const { colors, mode, toggleMode } = useAppTheme();
  const styles = useThemeStyles(createStyles);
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
  const isDark = mode === 'dark';
  const themeToggleLabel = strings.isId
    ? isDark
      ? 'Aktifkan mode terang'
      : 'Aktifkan mode gelap'
    : isDark
      ? 'Switch to light mode'
      : 'Switch to dark mode';
  const isDesktop = width >= 768;
  const isWideDesktop = width >= 1060;
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [mobileBarWidth, setMobileBarWidth] = useState(width);
  // Controls exact millisecond when dark ink applies to active icon (synced with white pill)
  const [visualInkTab, setVisualInkTab] = useState<NavTabIndex | null>(currentTab);

  const prevTabRef = useRef<NavTabIndex>(currentTab);
  const inkTimerClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inkTimerApplyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ejectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Vortex Suction & Eject navbar animation values
  const fromIndexAnim = useRef(new Animated.Value(currentTab)).current;
  const toIndexAnim = useRef(new Animated.Value(currentTab)).current;
  const coreIndexAnim = useRef(new Animated.Value(currentTab)).current;

  // Phase 1: Old button suction ("disedot masuk ke tombol")
  const suckScaleX = useRef(new Animated.Value(0)).current;
  const suckScaleY = useRef(new Animated.Value(0)).current;
  const suckOpacity = useRef(new Animated.Value(0)).current;
  const suckPull = useRef(new Animated.Value(0)).current;

  // Phase 2: Liquid droplet core traveling into target button
  const coreOpacity = useRef(new Animated.Value(0)).current;
  const coreStretch = useRef(new Animated.Value(0)).current;

  // Phase 3: New clicked button ejection ("dikeluarkan dari tombol")
  const ejectScaleX = useRef(new Animated.Value(1)).current;
  const ejectScaleY = useRef(new Animated.Value(1)).current;
  const ejectOpacity = useRef(new Animated.Value(1)).current;
  const haloScale = useRef(new Animated.Value(0.4)).current;
  const haloOpacity = useRef(new Animated.Value(0)).current;

  // Per-tab icon reactive gulp & pop
  const iconScales = useRef([
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
    new Animated.Value(1),
  ]).current;
  const iconHops = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  // Screen entrance crossfade + subtle vertical glide
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenTranslateY = useRef(new Animated.Value(0)).current;
  const screenScale = useRef(new Animated.Value(1)).current;
  // Refresh icon spin
  const refreshSpin = useRef(new Animated.Value(0)).current;

  const clearNavTimers = useCallback(() => {
    if (inkTimerClearRef.current) clearTimeout(inkTimerClearRef.current);
    if (inkTimerApplyRef.current) clearTimeout(inkTimerApplyRef.current);
    if (ejectTimerRef.current) clearTimeout(ejectTimerRef.current);
  }, []);

  const triggerEjectBurst = useCallback(
    (targetIdx: NavTabIndex) => {
      setVisualInkTab(targetIdx);
      ejectOpacity.setValue(1);
      ejectScaleX.setValue(0.12);
      ejectScaleY.setValue(0.16);
      haloOpacity.setValue(0.78);
      haloScale.setValue(0.34);

      // Asymmetric liquid spring pop-out + radial pressure halo + icon pop
      Animated.parallel([
        Animated.spring(ejectScaleX, {
          toValue: 1,
          damping: 10,
          stiffness: 285,
          mass: 0.68,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(ejectScaleY, {
          toValue: 1,
          damping: 11,
          stiffness: 335,
          mass: 0.62,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(haloScale, {
          toValue: 1.48,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(haloOpacity, {
          toValue: 0,
          duration: 340,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(iconScales[targetIdx], {
          toValue: 1,
          velocity: 3.4,
          damping: 9,
          stiffness: 310,
          mass: 0.58,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.timing(iconHops[targetIdx], {
            toValue: -3,
            duration: 95,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(iconHops[targetIdx], {
            toValue: 0,
            damping: 10,
            stiffness: 280,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]).start();
    },
    [ejectOpacity, ejectScaleX, ejectScaleY, haloOpacity, haloScale, iconHops, iconScales],
  );

  const triggerNavVortex = useCallback(
    (fromIdx: NavTabIndex, toIdx: NavTabIndex) => {
      clearNavTimers();
      suckScaleX.stopAnimation();
      suckScaleY.stopAnimation();
      suckOpacity.stopAnimation();
      suckPull.stopAnimation();
      coreIndexAnim.stopAnimation();
      coreOpacity.stopAnimation();
      coreStretch.stopAnimation();
      ejectScaleX.stopAnimation();
      ejectScaleY.stopAnimation();
      haloScale.stopAnimation();
      haloOpacity.stopAnimation();

      // Ensure all non-participating tab icons sit cleanly at rest
      for (let i = 0; i < 5; i++) {
        if (i !== fromIdx && i !== toIdx) {
          iconScales[i].stopAnimation();
          iconHops[i].stopAnimation();
          iconScales[i].setValue(1);
          iconHops[i].setValue(0);
        }
      }
      iconHops[fromIdx].stopAnimation();
      iconHops[fromIdx].setValue(0);
      // Same button tapped -> playful quick suck-in & eject-out pulse
      if (fromIdx === toIdx) {
        toIndexAnim.setValue(toIdx);
        suckOpacity.setValue(0);
        coreOpacity.setValue(0);
        Animated.parallel([
          Animated.timing(ejectScaleX, {
            toValue: 0.16,
            duration: 115,
            easing: Easing.in(Easing.back(1.5)),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(ejectScaleY, {
            toValue: 0.18,
            duration: 115,
            easing: Easing.in(Easing.back(1.5)),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(iconScales[toIdx], {
            toValue: 0.82,
            duration: 110,
            easing: Easing.in(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start();

        inkTimerClearRef.current = setTimeout(() => setVisualInkTab(null), 70);
        ejectTimerRef.current = setTimeout(() => triggerEjectBurst(toIdx), 120);
        return;
      }

      const dir = toIdx > fromIdx ? 1 : -1;

      // Setup Stage 1 (Suction at old button) & Stage 3 (Hidden inside new button)
      fromIndexAnim.setValue(fromIdx);
      toIndexAnim.setValue(toIdx);
      coreIndexAnim.setValue(fromIdx);

      suckOpacity.setValue(1);
      suckScaleX.setValue(1);
      suckScaleY.setValue(1);
      suckPull.setValue(0);

      ejectOpacity.setValue(0);
      ejectScaleX.setValue(0.12);
      ejectScaleY.setValue(0.16);
      haloOpacity.setValue(0);
      coreOpacity.setValue(0);
      coreStretch.setValue(0);

      setVisualInkTab(fromIdx);

      // Stage 1: Vacuum implosion into old button pinhole ("disedot")
      Animated.parallel([
        Animated.timing(suckScaleX, {
          toValue: 0.05,
          duration: 150,
          easing: Easing.in(Easing.back(1.65)),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(suckScaleY, {
          toValue: 0.07,
          duration: 150,
          easing: Easing.in(Easing.back(1.55)),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(suckPull, {
          toValue: dir * 9,
          duration: 150,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.sequence([
          Animated.delay(95),
          Animated.timing(suckOpacity, {
            toValue: 0,
            duration: 55,
            easing: Easing.in(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        // Old icon gulps inward as it swallows the pill
        Animated.sequence([
          Animated.timing(iconScales[fromIdx], {
            toValue: 0.78,
            duration: 85,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(iconScales[fromIdx], {
            toValue: 1,
            damping: 12,
            stiffness: 260,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        // New icon compresses slightly as it absorbs incoming energy
        Animated.timing(iconScales[toIdx], {
          toValue: 0.8,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(iconHops[toIdx], {
          toValue: 2,
          duration: 130,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();

      // Stage 2: Concentrated liquid core zips into target button pinhole
      Animated.sequence([
        Animated.delay(45),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(coreOpacity, {
              toValue: 0.95,
              duration: 25,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.delay(65),
            Animated.timing(coreOpacity, {
              toValue: 0,
              duration: 30,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
          Animated.timing(coreIndexAnim, {
            toValue: toIdx,
            duration: 115,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.sequence([
            Animated.timing(coreStretch, {
              toValue: 1,
              duration: 55,
              easing: Easing.out(Easing.quad),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.timing(coreStretch, {
              toValue: 0,
              duration: 60,
              easing: Easing.in(Easing.quad),
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]),
      ]).start();

      // Release dark ink on old tab once pill shrinks past halfway
      inkTimerClearRef.current = setTimeout(() => {
        setVisualInkTab(null);
      }, 70);

      // Stage 3: Erupt / eject pill out from the clicked button ("dikeluarkan")
      ejectTimerRef.current = setTimeout(() => {
        triggerEjectBurst(toIdx);
      }, 140);
    },
    [
      clearNavTimers,
      coreIndexAnim,
      coreOpacity,
      coreStretch,
      ejectOpacity,
      ejectScaleX,
      ejectScaleY,
      fromIndexAnim,
      haloOpacity,
      haloScale,
      iconHops,
      iconScales,
      suckOpacity,
      suckPull,
      suckScaleX,
      suckScaleY,
      toIndexAnim,
      triggerEjectBurst,
    ],
  );

  const handleNavPress = useCallback(
    (nextTab: NavTabIndex) => {
      if (nextTab === currentTab) {
        triggerNavVortex(currentTab, currentTab);
        return;
      }
      const prev = prevTabRef.current;
      prevTabRef.current = nextTab;
      triggerNavVortex(prev, nextTab);
      setCurrentTab(nextTab);
    },
    [currentTab, setCurrentTab, triggerNavVortex],
  );

  useEffect(() => {
    return () => clearNavTimers();
  }, [clearNavTimers]);

  useEffect(() => {
    // Catch programmatic tab transitions (e.g. from Home/Alerts/KPI Ribbon)
    if (prevTabRef.current !== currentTab) {
      const prev = prevTabRef.current;
      prevTabRef.current = currentTab;
      triggerNavVortex(prev, currentTab);
    }

    // Smooth screen entrance choreography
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
  }, [currentTab, screenOpacity, screenScale, screenTranslateY, triggerNavVortex]);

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

  const coreScaleMain = coreStretch.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 2.35],
  });
  const coreScaleCross = coreStretch.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 0.52],
  });

  if (isDesktop) {
    const railSteps = [0, RAIL_STRIDE, RAIL_STRIDE * 2, RAIL_STRIDE * 3, RAIL_STRIDE * 4];
    const railFromY = Animated.add(
      fromIndexAnim.interpolate({
        inputRange: [0, 1, 2, 3, 4],
        outputRange: railSteps,
      }),
      suckPull,
    );
    const railToY = toIndexAnim.interpolate({
      inputRange: [0, 1, 2, 3, 4],
      outputRange: railSteps,
    });
    const railCoreY = coreIndexAnim.interpolate({
      inputRange: [0, 1, 2, 3, 4],
      outputRange: railSteps,
    });

    return (
      <SafeAreaView style={styles.desktopRoot} edges={['top', 'bottom', 'left', 'right']}>
        {/* Slim Icon Rail with Vortex Suction & Liquid Eject Pill */}
        <View style={styles.slimRail}>
          <TactileIconButton
            style={styles.railLogoWrap}
            onPress={() => handleNavPress(0)}
          >
            <Image source={LOGO_SOURCE} style={styles.railLogo} resizeMode="contain" />
          </TactileIconButton>

          <View style={styles.railTrack}>
            {/* Stage 1: Old Button Suction Implosion Pill */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.railSlidingPill,
                {
                  opacity: suckOpacity,
                  transform: [
                    { translateY: railFromY },
                    { scaleX: suckScaleX },
                    { scaleY: suckScaleY },
                  ],
                },
              ]}
            />

            {/* Stage 2: Traveling Liquid Core Stream */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.railCoreDroplet,
                {
                  opacity: coreOpacity,
                  transform: [
                    { translateY: railCoreY },
                    { scaleY: coreScaleMain },
                    { scaleX: coreScaleCross },
                  ],
                },
              ]}
            />

            {/* Stage 3a: Target Button Ejection Shockwave Halo */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.railHaloRing,
                {
                  opacity: haloOpacity,
                  transform: [{ translateY: railToY }, { scale: haloScale }],
                },
              ]}
            />

            {/* Stage 3b: Target Button Ejected Active White Circle */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.railSlidingPill,
                {
                  opacity: ejectOpacity,
                  transform: [
                    { translateY: railToY },
                    { scaleX: ejectScaleX },
                    { scaleY: ejectScaleY },
                  ],
                },
              ]}
            />

            {navItems.map((item) => {
              const selected = currentTab === item.index;
              const hasWhiteBg = visualInkTab === item.index;
              const iconColor = hasWhiteBg
                ? colors.onAccent
                : selected
                  ? colors.onAccent
                  : colors.secondaryText;

              return (
                <TactileIconButton
                  key={item.index}
                  style={styles.railBtn}
                  onPress={() => handleNavPress(item.index)}
                  accessibilityLabel={item.label}
                >
                  <Animated.View
                    style={{
                      transform: [{ scale: iconScales[item.index] }],
                    }}
                  >
                    <Ionicons
                      name={selected ? item.activeIcon : item.icon}
                      size={19}
                      color={iconColor}
                    />
                  </Animated.View>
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
              onPress={toggleMode}
              accessibilityLabel={themeToggleLabel}
            >
              <Ionicons
                name={isDark ? 'sunny-outline' : 'moon-outline'}
                size={16}
                color={colors.signalLime}
              />
            </TactileIconButton>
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
                <Ionicons name="refresh" size={16} color={colors.secondaryText} />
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
                iconColor={colors.emberVermilion}
                label={strings.isId ? 'Nasional' : 'National'}
                value={String(hotspots.length)}
              />
              <KpiChip
                icon="radio-button-on"
                iconColor={withinRadiusCount > 0 ? colors.amberGold : colors.signalLime}
                label={`${Math.round(alertRadiusKm)}km`}
                value={String(withinRadiusCount)}
              />
              <KpiChip
                icon="pulse"
                iconColor={colors.signalLime}
                label="US AQI"
                value={airQuality ? String(airQuality.usAqi) : '—'}
              />
              {isWideDesktop && weather && (
                <KpiChip
                  icon="thermometer-outline"
                  iconColor={colors.amberGold}
                  label={strings.isId ? 'Suhu' : 'Temp'}
                  value={`${weather.temperature.toFixed(1)}°C`}
                />
              )}
            </View>

            <View style={styles.kpiRightRow}>
              {isWideDesktop && <TouchableOpacity
                style={styles.searchPill}
                onPress={() => setLocationModalVisible(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="search-outline" size={14} color={colors.secondaryText} />
                <Text style={styles.searchPillText} numberOfLines={1}>
                  {strings.locationSearchPlaceholder}
                </Text>
              </TouchableOpacity>}

              <TouchableOpacity
                style={styles.activeRegionPill}
                onPress={() => setLocationModalVisible(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="location-outline" size={14} color={colors.skyCyan} />
                <Text style={styles.activeRegionText} numberOfLines={1}>
                  {selectedLocation.name}, {selectedLocation.region}
                </Text>
                <Ionicons name="chevron-down" size={13} color={colors.secondaryText} />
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

  // Mobile Layout (< 768px) with Vortex Suction & Liquid Eject Pill Indicator
  const horizontalPad = 8;
  const innerBarWidth = Math.max(200, mobileBarWidth - horizontalPad * 2);
  const slotWidth = innerBarWidth / 5;
  const pillWidth = 48;
  const baseLeft = horizontalPad + (slotWidth - pillWidth) / 2;
  const mobileSteps = [
    baseLeft,
    baseLeft + slotWidth,
    baseLeft + slotWidth * 2,
    baseLeft + slotWidth * 3,
    baseLeft + slotWidth * 4,
  ];
  const coreBaseLeft = baseLeft + (pillWidth - 10) / 2;
  const mobileCoreSteps = [
    coreBaseLeft,
    coreBaseLeft + slotWidth,
    coreBaseLeft + slotWidth * 2,
    coreBaseLeft + slotWidth * 3,
    coreBaseLeft + slotWidth * 4,
  ];

  const mobileFromX = Animated.add(
    fromIndexAnim.interpolate({
      inputRange: [0, 1, 2, 3, 4],
      outputRange: mobileSteps,
    }),
    suckPull,
  );
  const mobileToX = toIndexAnim.interpolate({
    inputRange: [0, 1, 2, 3, 4],
    outputRange: mobileSteps,
  });
  const mobileCoreX = coreIndexAnim.interpolate({
    inputRange: [0, 1, 2, 3, 4],
    outputRange: mobileCoreSteps,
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
            <Ionicons name="location-outline" size={14} color={colors.skyCyan} />
            <Text style={styles.mobileRegionText} numberOfLines={1}>
              {selectedLocation.name}
            </Text>
            <Ionicons name="chevron-down" size={13} color={colors.secondaryText} />
          </TouchableOpacity>
        </View>

        <View style={styles.mobileTopRight}>
          <TouchableOpacity
            style={styles.mobileSearchBtn}
            onPress={() => setLocationModalVisible(true)}
            hitSlop={6}
            accessibilityLabel={strings.locationSearchPlaceholder}
          >
            <Ionicons name="search-outline" size={15} color={colors.secondaryText} />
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
              <Ionicons name="refresh" size={15} color={colors.secondaryText} />
            </Animated.View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mobileIconChip}
            onPress={toggleMode}
            accessibilityRole="button"
            accessibilityLabel={themeToggleLabel}
            hitSlop={6}
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={16}
              color={colors.signalLime}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Mobile Live KPI Ribbon */}
      <View style={styles.mobileKpiRibbon}>
        <TouchableOpacity
          style={styles.mobileRibbonChip}
          onPress={() => setCurrentTab(1)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            strings.isId
              ? `Titik api se-Indonesia: ${hotspots.length}`
              : `Hotspots nationwide: ${hotspots.length}`
          }
        >
          <Ionicons name="flame" size={14} color={colors.emberVermilion} />
          <Text style={styles.mobileRibbonLabel}>
            {strings.isId ? 'Nasional' : 'National'}
          </Text>
          <Text style={styles.mobileRibbonVal}>{hotspots.length}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.mobileRibbonChip}
          onPress={() => setCurrentTab(1)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            strings.isId
              ? `Titik api dalam ${Math.round(alertRadiusKm)} km: ${withinRadiusCount}`
              : `Hotspots within ${Math.round(alertRadiusKm)} km: ${withinRadiusCount}`
          }
        >
          <Ionicons
            name="radio-button-on"
            size={14}
            color={withinRadiusCount > 0 ? colors.amberGold : colors.signalLime}
          />
          <Text style={styles.mobileRibbonLabel}>{Math.round(alertRadiusKm)}km</Text>
          <Text style={styles.mobileRibbonVal}>{withinRadiusCount}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.mobileRibbonChip}
          onPress={() => setCurrentTab(2)}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            airQuality
              ? `AQI ${airQuality.usAqi}`
              : strings.isId
                ? 'AQI belum tersedia'
                : 'AQI not available'
          }
        >
          <Ionicons
            name="pulse"
            size={14}
            color={
              airQuality
                ? getAqiCategoryColor(airQuality.usAqi)
                : colors.secondaryText
            }
          />
          <Text style={styles.mobileRibbonLabel}>AQI</Text>
          <Text style={styles.mobileRibbonVal}>
            {airQuality ? airQuality.usAqi : '—'}
          </Text>
        </TouchableOpacity>

        {airQuality && (
          <View style={styles.mobileRibbonChip}>
            <View
              style={[styles.ribbonDot, { backgroundColor: getAqiCategoryColor(airQuality.usAqi) }]}
            />
            <Text style={styles.mobileRibbonLabel} numberOfLines={1}>
              {getAqiCategoryLabel(airQuality.usAqi, strings.isId)}
            </Text>
          </View>
        )}

        {weather && (
          <View style={[styles.mobileRibbonChip, styles.ribbonWideChip]}>
            <Ionicons name="thermometer-outline" size={14} color={colors.amberGold} />
            <Text style={styles.mobileRibbonVal}>{weather.temperature.toFixed(1)}°C</Text>
            <Text style={styles.mobileRibbonLabel} numberOfLines={1}>
              {weather.relativeHumidity}%
            </Text>
          </View>
        )}
      </View>

      {renderScreens()}

      <SafeAreaView edges={['bottom']} style={styles.bottomBarSafe}>
        <View style={styles.bottomBar} onLayout={onMobileBarLayout}>
          {/* Stage 1: Old Button Suction Implosion Pill ("disedot") */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.mobileSlidingPill,
              {
                width: pillWidth,
                opacity: suckOpacity,
                transform: [
                  { translateX: mobileFromX },
                  { scaleX: suckScaleX },
                  { scaleY: suckScaleY },
                ],
              },
            ]}
          />

          {/* Stage 2: Traveling Liquid Droplet Core */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.mobileCoreDroplet,
              {
                opacity: coreOpacity,
                transform: [
                  { translateX: mobileCoreX },
                  { scaleX: coreScaleMain },
                  { scaleY: coreScaleCross },
                ],
              },
            ]}
          />

          {/* Stage 3a: Target Button Ejection Shockwave Halo */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.mobileHaloRing,
              {
                width: pillWidth,
                opacity: haloOpacity,
                transform: [
                  { translateX: mobileToX },
                  { scaleX: haloScale },
                  { scaleY: haloScale },
                ],
              },
            ]}
          />

          {/* Stage 3b: Target Button Ejected Active White Pill ("dikeluarkan") */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.mobileSlidingPill,
              {
                width: pillWidth,
                opacity: ejectOpacity,
                transform: [
                  { translateX: mobileToX },
                  { scaleX: ejectScaleX },
                  { scaleY: ejectScaleY },
                ],
              },
            ]}
          />

          {navItems.map((item) => {
            const selected = currentTab === item.index;
            const hasWhiteBg = visualInkTab === item.index;
            const iconColor = hasWhiteBg
              ? colors.onAccent
              : selected
                ? colors.pureWhite
                : colors.secondaryText;

            return (
              <TactileIconButton
                key={item.index}
                style={styles.navItem}
                onPress={() => handleNavPress(item.index)}
              >
                <Animated.View
                  style={[
                    styles.iconWrap,
                    {
                      transform: [
                        { translateY: iconHops[item.index] },
                        { scale: iconScales[item.index] },
                      ],
                    },
                  ]}
                >
                  <Ionicons
                    name={selected ? item.activeIcon : item.icon}
                    size={19}
                    color={iconColor}
                  />
                  {item.badge !== undefined && item.badge > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  )}
                </Animated.View>
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color: selected ? colors.onAccent : colors.secondaryText,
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
  const styles = useThemeStyles(createStyles);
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
}> = ({ icon, iconColor, label, value }) => {
  const styles = useThemeStyles(createStyles);
  return (
    <View style={styles.kpiChip}>
      <Ionicons name={icon} size={13} color={iconColor} />
      <Text style={styles.kpiChipLabel}>{label}:</Text>
      <Text style={styles.kpiChipVal}>{value}</Text>
    </View>
  );
};

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  safeRoot: {
    flex: 1,
    backgroundColor: colors.bgCanvas,
    overflow: 'hidden',
  },
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.bgCanvas,
  },
  tactileInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  slimRail: {
    width: 68,
    backgroundColor: colors.bgCanvas,
    borderRightWidth: 1,
    borderRightColor: colors.hairlineBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  railLogoWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLogo: {
    width: 28,
    height: 28,
  },
  railTrack: {
    backgroundColor: colors.surfaceCard,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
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
    backgroundColor: colors.signalLime,
  },
  railCoreDroplet: {
    position: 'absolute',
    top: 5 + (RAIL_BTN_SIZE - 10) / 2,
    left: 5 + (RAIL_BTN_SIZE - 10) / 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.signalLime,
  },
  railHaloRing: {
    position: 'absolute',
    top: 5,
    left: 5,
    width: RAIL_BTN_SIZE,
    height: RAIL_BTN_SIZE,
    borderRadius: RAIL_BTN_SIZE / 2,
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 164, 0.65)',
    backgroundColor: 'transparent',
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
    backgroundColor: colors.emberVermilion,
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
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLangText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.primaryText,
    letterSpacing: 0.5,
  },
  desktopMain: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  kpiTopBar: {
    minHeight: 64,
    paddingVertical: 10,
    backgroundColor: colors.bgCanvas,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairlineBorder,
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
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  kpiChipLabel: {
    fontSize: 11.5,
    color: colors.secondaryText,
    fontWeight: '500',
  },
  kpiChipVal: {
    fontSize: 12,
    color: colors.primaryText,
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
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minWidth: 180,
  },
  searchPillText: {
    fontSize: 12,
    color: colors.tertiaryText,
  },
  activeRegionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorderStrong,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.signalLime,
  },
  activeRegionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryText,
    maxWidth: 180,
  },
  mobileTopBar: {
    height: 54,
    backgroundColor: colors.bgCanvas,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairlineBorder,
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
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorderStrong,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexShrink: 1,
    minWidth: 0,
  },
  mobileRegionText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.primaryText,
    flexShrink: 1,
  },
  mobileTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mobileSearchBtn: {
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  mobileKpiRibbon: {
    backgroundColor: colors.bgCanvas,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairlineBorder,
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
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 5,
    minHeight: 36,
  },
  mobileRibbonLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.secondaryText,
  },
  mobileRibbonVal: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryText,
    fontVariant: ['tabular-nums'],
  },
  ribbonDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  ribbonWideChip: {
    flex: 1.35,
  },
  mobileIconChip: {
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 44,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileLangText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryText,
  },
  screenArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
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
    backgroundColor: colors.bgCanvas,
    borderTopWidth: 1,
    borderTopColor: colors.hairlineBorder,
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
    backgroundColor: colors.signalLime,
  },
  mobileCoreDroplet: {
    position: 'absolute',
    top: 18,
    left: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.signalLime,
  },
  mobileHaloRing: {
    position: 'absolute',
    top: 8,
    left: 0,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: 'rgba(92, 235, 164, 0.65)',
    backgroundColor: 'transparent',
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
    backgroundColor: colors.emberVermilion,
    borderRadius: 7,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: colors.pureWhite,
    fontSize: 10.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  navLabel: {
    marginTop: 3,
    fontSize: 11.5,
  },
});
