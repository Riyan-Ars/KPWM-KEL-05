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
import { useFireguard } from '../../../state/FireguardContext';
import {
  getAlertSeverityColor,
  getAlertTypeIconName,
} from '../data/alertModel';
import { EditorialCard } from '../../shared/widgets/EditorialCard';
import { StatusBadge } from '../../shared/widgets/StatusBadge';

type AlertFilterType = 'all' | 'hotspotsOnly' | 'aqiOnly';

export const AlertsScreen: React.FC = () => {
  const { strings, alerts, markAlertAsRead, markAllAlertsAsRead } = useFireguard();
  const [filter, setFilter] = useState<AlertFilterType>('all');

  const filteredList = useMemo(() => {
    return alerts.filter((a) => {
      if (filter === 'hotspotsOnly') return a.type === 'hotspotThermal';
      if (filter === 'aqiOnly') return a.type === 'airQualityDegraded';
      return true;
    });
  }, [alerts, filter]);

  return (
    <View style={styles.root}>
      {/* AppBar */}
      <View style={styles.appBar}>
        <View style={styles.containerMaxRow}>
          <Text style={styles.appBarTitle}>{strings.alertsTitle.toUpperCase()}</Text>
          <TouchableOpacity onPress={markAllAlertsAsRead} hitSlop={8}>
            <Text style={styles.markAllText}>{strings.markAllRead}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterBar}>
        <View style={[styles.containerMax, styles.filterBarInner]}>
          {(
            [
              [strings.isId ? 'Semua Peringatan' : 'All Alerts', 'all'],
              [strings.isId ? 'Titik Panas' : 'Thermal Hotspots', 'hotspotsOnly'],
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
      </View>
      <View style={styles.divider} />

      {/* Disclosure strip */}
      <View style={styles.disclosure}>
        <View style={[styles.containerMax, styles.disclosureInner]}>
          <Ionicons name="radio-outline" size={14} color={AppColors.secondaryText} />
          <Text style={styles.disclosureText}>{strings.alertsDisclosure}</Text>
        </View>
      </View>

      {/* List */}
      {filteredList.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="notifications-off-outline" size={48} color="#BDC4BE" />
          <Text style={styles.emptyText}>{strings.noAlerts}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          renderItem={({ item }) => {
            const sevColor = getAlertSeverityColor(item.severity);
            return (
              <EditorialCard
                onPress={() => markAlertAsRead(item.id)}
                padding={14}
                borderColor={item.isRead ? AppColors.borderSubtle : withAlpha(sevColor, 0.5)}
                borderWidth={item.isRead ? 1 : 1.5}
                backgroundColor={item.isRead ? AppColors.pureWhite : '#1F2430'}
              >
                <View style={styles.alertRow}>
                  <View
                    style={[
                      styles.alertIconBox,
                      { backgroundColor: withAlpha(sevColor, 0.12) },
                    ]}
                  >
                    <Ionicons
                      name={getAlertTypeIconName(item.type) as React.ComponentProps<typeof Ionicons>['name']}
                      size={20}
                      color={sevColor}
                    />
                  </View>

                  <View style={styles.alertBody}>
                    <View style={styles.alertTopRow}>
                      <Text style={styles.alertLocation} numberOfLines={1}>
                        {item.locationName}
                      </Text>
                      <StatusBadge label={item.severity} color={sevColor} />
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
    backgroundColor: AppColors.warmOffWhite,
  },
  appBar: {
    backgroundColor: AppColors.barBg,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  containerMax: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  containerMaxRow: {
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appBarTitle: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: AppColors.pureWhite,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: AppColors.pureWhite,
  },
  filterBar: {
    backgroundColor: AppColors.cardBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  filterBarInner: {
    flexDirection: 'row',
    gap: 8,
  },
  filterTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  filterTabActive: {
    backgroundColor: AppColors.primaryForest,
  },
  filterTabText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: AppColors.secondaryText,
  },
  filterTabTextActive: {
    color: AppColors.pureWhite,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: AppColors.dividerColor,
  },
  disclosure: {
    backgroundColor: '#171E27',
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
    fontSize: 10.5,
    color: '#9AA6B3',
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
  alertRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  alertIconBox: {
    padding: 8,
    borderRadius: 8,
    marginRight: 12,
  },
  alertBody: {
    flex: 1,
  },
  alertTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  alertLocation: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  alertTitle: {
    marginTop: 4,
    fontSize: 14,
    color: AppColors.primaryText,
  },
  alertSummary: {
    marginTop: 4,
    color: '#A9B4C0',
    lineHeight: 16,
  },
  alertFooter: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertSource: {
    fontSize: 10,
    color: '#7C8896',
  },
  alertTime: {
    fontSize: 10,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
});
