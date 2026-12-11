import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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
  const { width } = useWindowDimensions();
  const isCompact = width < 520;
  return (
    <BentoCard
      onPress={onPress}
      style={[
        styles.card,
        isCompact && styles.cardCompact,
        { borderTopColor: colors.hairlineBorderStrong },
      ]}
    >
      <View style={[styles.header, isCompact && styles.headerCompact]}>
        <Ionicons name={icon} size={isCompact ? 16 : 18} color={colors.tertiaryText} />
        <Text style={[styles.title, isCompact && styles.titleCompact, { color: colors.secondaryText }]}>{title}</Text>
        <View style={[styles.statusDot, { backgroundColor: color }]} />
        {onPress && <Ionicons name="arrow-forward" size={isCompact ? 15 : 17} color={colors.secondaryText} />}
      </View>
      <View style={[styles.valueRow, isCompact && styles.valueRowCompact]}>
        {loading ? <ActivityIndicator color={colors.signalLime} /> : <Text style={[styles.value, isCompact && styles.valueCompact, { color: colors.primaryText }]}>{value}</Text>}
        {unit && !loading && <Text style={[styles.unit, { color: colors.tertiaryText }]}>{unit}</Text>}
      </View>
      <Text style={[styles.note, isCompact && styles.noteCompact, { color: colors.secondaryText }]}>{note}</Text>
      {children && <View style={[styles.extra, isCompact && styles.extraCompact]}>{children}</View>}
    </BentoCard>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minHeight: 178 },
  cardCompact: { minHeight: 146 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerCompact: { gap: 6 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  title: { flex: 1, fontSize: 13, fontWeight: '600' },
  titleCompact: { fontSize: 12 },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6, marginTop: 18, minHeight: 53 },
  valueRowCompact: { marginTop: 12, minHeight: 38 },
  value: { fontFamily: FontFamily.sans, fontSize: 42, letterSpacing: -0.8, fontWeight: '600', fontVariant: ['tabular-nums'] },
  valueCompact: { fontSize: 30, letterSpacing: -0.6 },
  unit: { fontSize: 13 },
  note: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  noteCompact: { fontSize: 12, lineHeight: 17 },
  extra: { marginTop: 18 },
  extraCompact: { marginTop: 12 },
});
