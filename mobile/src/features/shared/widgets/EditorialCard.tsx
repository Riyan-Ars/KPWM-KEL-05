import React, { useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleProp,
  View,
  ViewStyle,
} from 'react-native';
import { AppColors } from '../../../core/theme/colors';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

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
  const scale = useRef(new Animated.Value(1)).current;

  const cardStyle: ViewStyle = {
    backgroundColor,
    borderColor,
    borderWidth,
    borderRadius,
    padding,
    overflow: 'hidden',
  };

  if (onPress) {
    const onPressIn = () => {
      Animated.spring(scale, {
        toValue: 0.982,
        damping: 16,
        stiffness: 300,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    };
    const onPressOut = () => {
      Animated.spring(scale, {
        toValue: 1,
        damping: 14,
        stiffness: 250,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    };

    return (
      <Pressable onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}>
        <Animated.View style={[cardStyle, style, { transform: [{ scale }] }]}>
          {children}
        </Animated.View>
      </Pressable>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
};
