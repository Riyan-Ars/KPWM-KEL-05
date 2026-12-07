import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { AppColors, withAlpha } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
import { DateFormatters } from '../../../core/utils/dateFormatters';
import { GeoUtils } from '../../../core/utils/geoUtils';
import { useFireguard } from '../../../state/FireguardContext';
import {
  AlertSeverity,
  getAlertSeverityColor,
  getAlertTypeIconName,
} from '../data/alertModel';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { StatusBadge } from '../../shared/widgets/StatusBadge';

type AlertFilterType = 'all' | 'hotspotsOnly' | 'aqiOnly';

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

export const AlertsScreen: React.FC = () => {
  const { strings, alerts, markAlertAsRead, markAllAlertsAsRead } = useFireguard();
  const [filter, setFilter] = useState<AlertFilterType>('all');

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
      {/* Sub-header & Filter Bar */}
      <View style={styles.filterBar}>
        <View style={[styles.containerMax, styles.filterBarInner]}>
          <View style={styles.filterPills}>
            {(
              [
                [strings.isId ? 'Semua' : 'All', 'all'],
                [strings.isId ? 'Titik Panas' : 'Hotspots', 'hotspotsOnly'],
                [strings.isId ? 'Kualitas Udara' : 'Air Quality', 'aqiOnly'],
              ] as const
            ).map(([label, type]) => {
              const active = filter === type;
              return (
                <TouchableOpacity
                  key={type}
                  style={[styles.filterTab, active && styles.filterTabActive]}
                  onPress={() => setFilter(type)}
                >
                  <Text style={[styles.filterTabText, active && styles.filterTabTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity onPress={markAllAlertsAsRead} hitSlop={8}>
            <Text style={styles.markAllText}>{strings.markAllRead}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Disclosure strip */}
      <View style={styles.disclosure}>
        <View style={[styles.containerMax, styles.disclosureInner]}>
          <Ionicons name="radio-outline" size={14} color={AppColors.skyCyan} />
          <Text style={styles.disclosureText}>{strings.alertsDisclosure}</Text>
        </View>
      </View>

      {/* List */}
      {filteredList.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="notifications-off-outline" size={44} color={AppColors.tertiaryText} />
          <Text style={styles.emptyText}>{strings.noAlerts}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          renderItem={({ item }) => {
            const sevColor = getAlertSeverityColor(item.severity);
            return (
              <EditorialCard
                onPress={() => markAlertAsRead(item.id)}
                padding={0}
                borderColor={
                  item.isRead ? AppColors.hairlineBorder : withAlpha(sevColor, 0.35)
                }
                backgroundColor={
                  item.isRead ? AppColors.surfaceCard : AppColors.surfaceElevated
                }
              >
                <View style={styles.cardRow}>
                  {/* 3px vertical left severity stripe */}
                  <View style={[styles.severityStripe, { backgroundColor: sevColor }]} />

                  <View style={styles.cardContent}>
                    <View style={styles.alertTopRow}>
                      <View style={styles.locationRow}>
                        <Ionicons
                          name={
                            getAlertTypeIconName(item.type) as React.ComponentProps<
                              typeof Ionicons
                            >['name']
                          }
                          size={14}
                          color={sevColor}
                        />
                        <Text style={styles.alertLocation} numberOfLines={1}>
                          {item.locationName}
                        </Text>
                      </View>

                      <View style={styles.badgeGroup}>
                        {item.distanceKm !== undefined && (
                          <View style={styles.distanceBadge}>
                            <Text style={styles.distanceText}>
                              {GeoUtils.formatDistance(item.distanceKm, strings.isId)}
                            </Text>
                          </View>
                        )}
                        <StatusBadge label={item.severity} color={sevColor} showDot={!item.isRead} />
                      </View>
                    </View>

                    <Text
                      style={[
                        styles.alertTitle,
                        { fontWeight: item.isRead ? '600' : '700' },
                      ]}
                    >
                      {item.title}
                    </Text>

                    <Text style={[AppTypography.bodySmall, styles.alertSummary]}>
                      {item.summary}
                    </Text>

                    <View style={styles.alertFooter}>
                      <Text style={styles.alertSource}>
                        {strings.alertsSourceLabel}: {item.source}
                      </Text>
                      <Text style={styles.alertTime}>
                        {DateFormatters.timeAgo(item.eventTime, strings.isId)}
                      </Text>
                    </View>
                  </View>
                </View>
              </EditorialCard>
            );
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: AppColors.bgPrimary,
  },
  containerMax: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  filterBar: {
    backgroundColor: AppColors.surfaceCard,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.hairlineBorder,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  filterBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  filterPills: {
    flexDirection: 'row',
    gap: 6,
  },
  filterTab: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: AppColors.surfaceElevated,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
  },
  filterTabActive: {
    backgroundColor: withAlpha(AppColors.emberVermilion, 0.14),
    borderColor: withAlpha(AppColors.emberVermilion, 0.45),
  },
  filterTabText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  filterTabTextActive: {
    color: AppColors.emberVermilion,
    fontWeight: '700',
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.skyCyan,
  },
  disclosure: {
    backgroundColor: AppColors.bgPrimary,
    borderBottomWidth: 1,
    borderBottomColor: AppColors.hairlineBorder,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  disclosureInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  disclosureText: {
    flex: 1,
    fontSize: 11,
    color: AppColors.secondaryText,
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
    color: AppColors.secondaryText,
    textAlign: 'center',
  },
  listContent: {
    padding: 16,
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  severityStripe: {
    width: 3,
  },
  cardContent: {
    flex: 1,
    padding: 14,
  },
  alertTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  alertLocation: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: AppColors.secondaryText,
    letterSpacing: 0.3,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  distanceBadge: {
    backgroundColor: withAlpha(AppColors.skyCyan, 0.12),
    borderWidth: 1,
    borderColor: withAlpha(AppColors.skyCyan, 0.3),
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  distanceText: {
    fontSize: 10,
    fontWeight: '700',
    color: AppColors.skyCyan,
    fontVariant: ['tabular-nums'],
  },
  alertTitle: {
    marginTop: 6,
    fontSize: 14,
    color: AppColors.primaryText,
  },
  alertSummary: {
    marginTop: 4,
    color: AppColors.secondaryText,
    lineHeight: 17,
  },
  alertFooter: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: AppColors.hairlineBorder,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertSource: {
    fontSize: 10.5,
    color: AppColors.tertiaryText,
  },
  alertTime: {
    fontSize: 10.5,
    fontWeight: '600',
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
});
