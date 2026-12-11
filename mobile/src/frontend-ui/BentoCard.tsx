import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { UiTokens } from './tokens';
import { useAppTheme } from '../core/theme/AppThemeContext';

export interface BentoCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
}

export function BentoCard({
  children, onPress, style, padding = 20,
  backgroundColor,
  borderColor, borderWidth = 1,
  borderRadius = UiTokens.radius.card,
}: BentoCardProps) {
  const { colors } = useAppTheme();
  const surface: ViewStyle = {
    padding,
    backgroundColor: backgroundColor ?? colors.surfaceCard,
    borderColor: borderColor ?? colors.hairlineBorder,
    borderWidth,
    borderRadius,
  };
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress}
        style={({ pressed }) => [styles.card, surface, style, pressed && styles.pressed]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, surface, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden', minWidth: 0, borderTopWidth: 1 },
  pressed: { opacity: 0.9, transform: [{ scale: 0.995 }] },
});
