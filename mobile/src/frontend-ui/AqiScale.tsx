import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FontFamily } from '../core/theme/typography';
import { useAppTheme } from '../core/theme/AppThemeContext';

export function AqiScale({ value }: { value: number | null }) {
  const { colors } = useAppTheme();
  const clamped = value === null ? null : Math.max(0, Math.min(500, value));
  const markerColor = value === null
    ? colors.tertiaryText
    : value <= 50
      ? colors.statusGood
      : value <= 100
        ? colors.statusModerate
        : value <= 150
          ? colors.statusUnhealthySensitive
          : value <= 200
            ? colors.statusUnhealthy
            : value <= 300
              ? colors.statusVeryUnhealthy
              : colors.statusHazardous;
  return (
    <View style={styles.root} accessible accessibilityLabel={value === null ? 'US AQI —' : `US AQI ${value}`}>
      <View style={[styles.track, { backgroundColor: colors.surfaceElevated }]} />
      {clamped !== null && <View style={[styles.marker, { left: `${clamped / 5}%`, backgroundColor: markerColor, borderColor: colors.bgCanvas }]} />}
      <View style={styles.labels}><Text style={[styles.label, { color: colors.secondaryText }]}>0</Text><Text style={[styles.label, { color: colors.secondaryText }]}>US AQI</Text><Text style={[styles.label, { color: colors.secondaryText }]}>500+</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'relative' },
  track: { height: 4, overflow: 'hidden', borderRadius: 2, marginTop: 6 },
  marker: { position: 'absolute', top: 4, width: 8, height: 8, marginLeft: -4, borderRadius: 4, borderWidth: 1 },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 },
  label: { fontFamily: FontFamily.mono, fontSize: 11 },
});
