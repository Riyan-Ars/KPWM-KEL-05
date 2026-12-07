import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppColors } from '../../../core/theme/colors';
import { NavTabIndex, useFireguard } from '../../../state/FireguardContext';
import { AirQualityScreen } from '../../air_quality/presentation/AirQualityScreen';
import { AlertsScreen } from '../../alerts/presentation/AlertsScreen';
import { HomeScreen } from '../../home/presentation/HomeScreen';
import { MapScreen } from '../../map/presentation/MapScreen';
import { ProfileScreen } from '../../profile/presentation/ProfileScreen';

const INACTIVE_COLOR = '#6B7888';

export const AppNavScaffold: React.FC = () => {
  const { currentTab, setCurrentTab, strings, unreadAlertsCount, locale, setLocale } =
    useFireguard();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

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
      icon: 'cloud-outline',
      activeIcon: 'cloud',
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
            <View style={styles.sidebarBrandIcon}>
              <Ionicons name="flame" size={18} color={AppColors.pureWhite} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sidebarBrandTitle}>FIREGUARD</Text>
              <Text style={styles.sidebarBrandSub}>
                {strings.isId ? 'Pemantau Nusantara' : 'Indonesia Sentinel'}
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
                    size={20}
                    color={selected ? AppColors.primaryForest : INACTIVE_COLOR}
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
            <Text style={styles.sidebarLangTitle}>
              {strings.isId ? 'Bahasa / Language' : 'Language / Bahasa'}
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
                      {code === 'id' ? '🇮🇩 ID' : '🇬🇧 EN'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        <View style={styles.desktopContent}>{renderScreens()}</View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeRoot} edges={['top', 'left', 'right']}>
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
                    size={22}
                    color={selected ? AppColors.primaryForest : INACTIVE_COLOR}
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
                      color: selected ? AppColors.primaryForest : INACTIVE_COLOR,
                      fontWeight: selected ? '600' : '400',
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeRoot: {
    flex: 1,
    backgroundColor: AppColors.barBg,
  },
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: AppColors.warmOffWhite,
  },
  sidebar: {
    width: 236,
    backgroundColor: AppColors.barBg,
    borderRightWidth: 1,
    borderRightColor: AppColors.borderSubtle,
    paddingHorizontal: 14,
    paddingVertical: 18,
    justifyContent: 'space-between',
  },
  sidebarBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.dividerColor,
  },
  sidebarBrandIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: AppColors.alertOrange,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarBrandTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 2,
    color: AppColors.pureWhite,
  },
  sidebarBrandSub: {
    fontSize: 11,
    color: AppColors.secondaryText,
    marginTop: 1,
  },
  sidebarNavList: {
    flex: 1,
    marginTop: 18,
    gap: 6,
  },
  sidebarNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
  },
  sidebarNavItemActive: {
    backgroundColor: 'rgba(255, 122, 61, 0.14)',
  },
  sidebarNavLabel: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    color: AppColors.secondaryText,
  },
  sidebarNavLabelActive: {
    color: AppColors.primaryForest,
    fontWeight: '700',
  },
  sidebarBadge: {
    backgroundColor: AppColors.alertOrange,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarFooter: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: AppColors.dividerColor,
  },
  sidebarLangTitle: {
    fontSize: 10.5,
    fontWeight: '600',
    color: AppColors.secondaryText,
    marginBottom: 8,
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
    borderColor: AppColors.borderSubtle,
    backgroundColor: AppColors.cardBg,
    alignItems: 'center',
  },
  langBtnActive: {
    borderColor: AppColors.primaryForest,
    backgroundColor: 'rgba(255, 122, 61, 0.16)',
  },
  langBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  langBtnTextActive: {
    color: AppColors.primaryForest,
  },
  desktopContent: {
    flex: 1,
  },
  screenArea: {
    flex: 1,
    backgroundColor: AppColors.warmOffWhite,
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
    backgroundColor: AppColors.deepForest,
    borderTopWidth: 1,
    borderTopColor: '#232C38',
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    flex: 1,
  },
  iconWrap: {
    position: 'relative',
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 14,
  },
  iconWrapActive: {
    backgroundColor: 'rgba(255, 122, 61, 0.16)',
  },
  badge: {
    position: 'absolute',
    right: 8,
    top: -2,
    backgroundColor: AppColors.alertOrange,
    borderRadius: 8,
    minWidth: 15,
    height: 15,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: AppColors.pureWhite,
    fontSize: 9,
    fontWeight: '700',
  },
  navLabel: {
    marginTop: 3,
    fontSize: 11,
  },
});
