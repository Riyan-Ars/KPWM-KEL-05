import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  LayoutAnimation,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';
import { withAlpha } from '../../../core/theme/colors';
import { useAppTheme, useThemeStyles, type ThemeColors } from '../../../core/theme/AppThemeContext';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { GeoUtils } from '../../../core/utils/geoUtils';
import { useFireguard } from '../../../state/FireguardContext';
import {
  AlertSeverity,
  getAlertSeverityColor,
  getAlertTypeIconName,
} from '../data/alertModel';
import {
  AnimatedExpandSection,
  TactilePressable,
} from '../../shared/widgets/AnimatedMotion';
import { StatusBadge } from '../../shared/widgets/StatusBadge';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type AlertFilterType = 'all' | 'hotspotsOnly' | 'aqiOnly';

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const SEVERITY_LABEL: Record<AlertSeverity, { id: string; en: string }> = {
  critical: { id: 'Bahaya', en: 'Danger' },
  warning: { id: 'Waspada', en: 'Warning' },
  info: { id: 'Info', en: 'Info' },
};

export const AlertsScreen: React.FC = () => {
  const { colors, typography } = useAppTheme();
  const styles = useThemeStyles(createStyles);
  const { strings, alerts, hotspots, markAlertAsRead, markAllAlertsAsRead, setCurrentTab, focusHotspotOnMap } =
    useFireguard();
  const [filter, setFilter] = useState<AlertFilterType>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const isId = strings.isId;

  const filteredList = useMemo(() => {
    return alerts
      .filter((a) => {
        if (filter === 'hotspotsOnly') return a.type === 'hotspotThermal';
        if (filter === 'aqiOnly') return a.type === 'airQualityDegraded';
        return true;
      })
      .slice()
      .sort((a, b) => {
        const rankDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
        if (rankDiff !== 0) return rankDiff;
        return b.eventTime.getTime() - a.eventTime.getTime();
      });
  }, [alerts, filter]);

  return (
    <View style={styles.root}>
      {/* Filter & Action Header */}
      <View style={styles.headerWrap}>
        <View style={styles.containerMax}>
          <View style={styles.titleRow}>
            <View>
              <Text style={typography.pageTitle}>{strings.alertsTitle}</Text>
              <Text style={styles.subCount}>
                {filteredList.length} {isId ? 'peringatan' : 'alerts'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.ghostActionBtn}
              onPress={markAllAlertsAsRead}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Ionicons name="checkmark-done-outline" size={16} color={colors.primaryText} />
              <Text style={styles.ghostActionText}>{strings.markAllRead}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.filterPills}>
            {(
              [
                [isId ? 'Semua' : 'All', 'all'],
                [isId ? 'Titik Api' : 'Hotspots', 'hotspotsOnly'],
                [isId ? 'Kualitas Udara' : 'Air Quality', 'aqiOnly'],
              ] as const
            ).map(([label, type]) => {
              const active = filter === type;
              return (
                <TactilePressable
                  key={type}
                  style={[styles.filterPill, active && styles.filterPillActive]}
                  onPress={() => setFilter(type)}
                >
                  <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                    {label}
                  </Text>
                </TactilePressable>
              );
            })}
          </View>
        </View>
      </View>

      {filteredList.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="notifications-off-outline" size={42} color={colors.tertiaryText} />
          <Text style={styles.emptyText}>{strings.noAlerts}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item, index }) => {
            const sevColor = getAlertSeverityColor(item.severity);
            const isExpanded =
              expandedId === item.id || (expandedId === null && index === 0);

            return (
              <TactilePressable
                scaleTo={0.985}
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  }
                  setExpandedId(isExpanded ? '__none__' : item.id);
                  if (!item.isRead) markAlertAsRead(item.id);
                }}
                style={[
                  styles.accordionCard,
                  isExpanded && styles.accordionCardExpanded,
                  !item.isRead && { borderColor: withAlpha(sevColor, 0.35) },
                ]}
              >
                <View style={styles.cardTopRow}>
                  <View
                    style={[
                      styles.iconSquare,
                      { backgroundColor: withAlpha(sevColor, 0.12) },
                    ]}
                  >
                    <Ionicons
                      name={
                        getAlertTypeIconName(item.type) as React.ComponentProps<
                          typeof Ionicons
                        >['name']
                      }
                      size={18}
                      color={sevColor}
                    />
                  </View>

                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.itemCode} numberOfLines={1}>
                      {item.locationName}
                    </Text>
                    <Text style={styles.itemTitle} numberOfLines={isExpanded ? 2 : 1}>
                      {item.title}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <StatusBadge
                      label={isId ? SEVERITY_LABEL[item.severity].id : SEVERITY_LABEL[item.severity].en}
                      color={sevColor}
                      showDot={!item.isRead}
                    />
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={15}
                      color={colors.tertiaryText}
                    />
                  </View>
                </View>

                <View style={styles.chipsRow}>
                  {item.distanceKm !== undefined && (
                    <View style={styles.metaChip}>
                      <Text style={styles.metaChipText}>
                        {GeoUtils.formatDistance(item.distanceKm, isId)}
                      </Text>
                    </View>
                  )}
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>
                      {DateFormatters.timeAgo(item.eventTime, isId)}
                    </Text>
                  </View>
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>{item.source}</Text>
                  </View>
                </View>

                {isExpanded && (
                  <AnimatedExpandSection style={styles.expandedSection}>
                    <View
                      style={[
                        styles.calloutBox,
                        {
                          backgroundColor: withAlpha(sevColor, 0.09),
                          borderColor: withAlpha(sevColor, 0.24),
                        },
                      ]}
                    >
                      <Ionicons name="alert-circle-outline" size={15} color={sevColor} />
                      <Text style={styles.calloutSummary}>{item.summary}</Text>
                    </View>

                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={styles.actionBtn}
                        onPress={() => {
                          if (item.type === 'airQualityDegraded') {
                            setCurrentTab(2);
                            return;
                          }
                          if (hotspots.length > 0) {
                            const target =
                              item.distanceKm !== undefined
                                ? hotspots.reduce((best, cur) =>
                                    Math.abs((cur.distanceKm ?? 9999) - item.distanceKm!) <
                                    Math.abs((best.distanceKm ?? 9999) - item.distanceKm!)
                                      ? cur
                                      : best,
                                  )
                                : hotspots[0];
                            focusHotspotOnMap(target);
                            return;
                          }
                          setCurrentTab(1);
                        }}
                        accessibilityRole="button"
                      >
                        <Ionicons name="compass-outline" size={16} color={colors.primaryText} />
                        <Text style={styles.actionBtnText}>
                          {item.type === 'airQualityDegraded'
                            ? isId
                              ? 'Buka Kualitas Udara'
                              : 'View Air Quality'
                            : isId
                              ? 'Lihat di peta'
                              : 'View on map'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </AnimatedExpandSection>
                )}
              </TactilePressable>
            );
          }}
        />
      )}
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
    maxWidth: 900,
    alignSelf: 'center',
  },
  headerWrap: {
    backgroundColor: colors.bgCanvas,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairlineBorder,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  subCount: {
    marginTop: 2,
    fontSize: 12,
    color: colors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  ghostActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorderStrong,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 44,
  },
  ghostActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryText,
  },
  filterPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  filterPill: {
    paddingHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
  },
  filterPillActive: {
    backgroundColor: colors.signalLime,
    borderColor: colors.signalLime,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondaryText,
  },
  filterPillTextActive: {
    color: colors.onAccent,
    fontWeight: '700',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondaryText,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  accordionCard: {
    backgroundColor: colors.surfaceCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
    padding: 14,
  },
  accordionCardExpanded: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.hairlineBorderStrong,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconSquare: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCode: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  itemTitle: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryText,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  metaChip: {
    backgroundColor: colors.bgPrimary,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderWidth: 1,
    borderColor: colors.hairlineBorder,
  },
  metaChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  expandedSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.hairlineBorder,
  },
  calloutBox: {
    borderRadius: 11,
    borderWidth: 1,
    padding: 11,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  calloutSummary: {
    flex: 1,
    fontSize: 13,
    color: colors.primaryText,
    lineHeight: 19,
  },
  actionRow: {
    marginTop: 10,
    flexDirection: 'row',
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1,
    borderColor: colors.hairlineBorderStrong,
    borderRadius: 10,
    paddingVertical: 9,
    minHeight: 44,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryText,
  },
});
