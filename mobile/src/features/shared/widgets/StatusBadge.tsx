import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { withAlpha } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';

interface StatusBadgeProps {
  label: string;
  color: string;
  iconName?: string;
  showDot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  color,
  iconName,
  showDot = true,
}) => {
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: withAlpha(color, 0.12),
          borderColor: withAlpha(color, 0.32),
        },
      ]}
    >
      {showDot && <View style={[styles.dot, { backgroundColor: color }]} />}
      {iconName && (
        <Ionicons
          name={iconName as React.ComponentProps<typeof Ionicons>['name']}
          size={11}
          color={color}
          style={styles.icon}
        />
      )}
      <Text style={[AppTypography.badgeLabel, styles.label, { color }]} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontVariant: ['tabular-nums'],
  },
});
