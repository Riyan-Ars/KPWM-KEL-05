import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleProp,
  ViewStyle,
} from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const TactilePressable: React.FC<{
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  accessibilityLabel?: string;
  hitSlop?: number;
}> = ({
  children,
  onPress,
  style,
  scaleTo = 0.97,
  accessibilityLabel,
  hitSlop,
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scale, {
      toValue: scaleTo,
      damping: 16,
      stiffness: 320,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      damping: 14,
      stiffness: 260,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      accessibilityLabel={accessibilityLabel}
      hitSlop={hitSlop}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
};

export const AnimatedExpandSection: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}> = ({ children, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-6)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        damping: 18,
        stiffness: 240,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

export const AnimatedHudEntrance: React.FC<{
  triggerKey: string;
  fromDesktopLeft?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}> = ({ triggerKey, fromDesktopLeft = false, style, children }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const offset = useRef(new Animated.Value(fromDesktopLeft ? -20 : 22)).current;
  const scale = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    opacity.setValue(0);
    offset.setValue(fromDesktopLeft ? -20 : 22);
    scale.setValue(0.96);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(offset, {
        toValue: 0,
        damping: 18,
        stiffness: 230,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(scale, {
        toValue: 1,
        damping: 18,
        stiffness: 240,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [triggerKey, fromDesktopLeft, offset, opacity, scale]);

  const translateTransform = fromDesktopLeft
    ? { translateX: offset }
    : { translateY: offset };

  return (
    <Animated.View
      style={[
        style,
        {
          opacity,
          transform: [translateTransform, { scale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};
