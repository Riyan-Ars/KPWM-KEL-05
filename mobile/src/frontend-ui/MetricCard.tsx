import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { FontFamily } from '../core/theme/typography';
import { useAppTheme } from '../core/theme/AppThemeContext';
import { BentoCard } from './BentoCard';

interface MetricCardProps {
  title: string;
  value: string;
  unit?: string;
  note: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  loading?: boolean;
  onPress?: () => void;
  children?: React.ReactNode;
}

export function MetricCard({ title, value, unit, note, icon, color, loading, onPress, children }: MetricCardProps) {
  const { colors } = useAppTheme();
  return (
    <BentoCard onPress={onPress} style={[styles.card, { borderTopColor: colors.hairlineBorderStrong }]}>
      <View style={styles.header}>
        <Ionicons name={icon} size={18} color={colors.tertiaryText} />
        <Text style={[styles.title, { color: colors.secondaryText }]}>{title}</Text>
        <View style={[styles.statusDot, { backgroundColor: color }]} />
        {onPress && <Ionicons name="arrow-forward" size={17} color={colors.secondaryText} />}
      </View>
      <View style={styles.valueRow}>
        {loading ? <ActivityIndicator color={colors.signalLime} /> : <Text style={[styles.value, { color: colors.primaryText }]}>{value}</Text>}
        {unit && !loading && <Text style={[styles.unit, { color: colors.tertiaryText }]}>{unit}</Text>}
      </View>
      <Text style={[styles.note, { color: colors.secondaryText }]}>{note}</Text>
      {children && <View style={styles.extra}>{children}</View>}
    </BentoCard>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minHeight: 178 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  title: { flex: 1, fontSize: 13, fontWeight: '600' },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6, marginTop: 18, minHeight: 53 },
  value: { fontFamily: FontFamily.sans, fontSize: 42, letterSpacing: -0.8, fontWeight: '600', fontVariant: ['tabular-nums'] },
  unit: { fontSize: 13 },
  note: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  extra: { marginTop: 18 },
});
