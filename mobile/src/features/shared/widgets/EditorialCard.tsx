import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AppColors } from '../../../core/theme/colors';

interface EditorialCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
}

export const EditorialCard: React.FC<EditorialCardProps> = ({
  children,
  onPress,
  style,
  padding = 16,
  backgroundColor = AppColors.surfaceCard,
  borderColor = AppColors.hairlineBorder,
  borderWidth = 1,
  borderRadius = 16,
}) => {
  const cardStyle: ViewStyle = {
    backgroundColor,
    borderColor,
    borderWidth,
    borderRadius,
    padding,
    overflow: 'hidden',
  };

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          cardStyle,
          pressed && styles.pressed,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.88,
    backgroundColor: AppColors.surfaceElevated,
  },
});
