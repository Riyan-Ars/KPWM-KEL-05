import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';
import { useAppTheme } from '../../../core/theme/AppThemeContext';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export interface CompassRoseDialProps {
  degrees: number;
  directionLabel: string;
  subLabel?: string;
  size?: number;
}

export const CompassRoseDial: React.FC<CompassRoseDialProps> = ({
  degrees,
  directionLabel,
  subLabel,
  size = 78,
}) => {
  const { colors } = useAppTheme();
  const rotAnim = useRef(new Animated.Value(degrees)).current;

  useEffect(() => {
    Animated.spring(rotAnim, {
      toValue: degrees,
      damping: 16,
      stiffness: 140,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [degrees, rotAnim]);

  const rotateStr = rotAnim.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 5;
  const tickCount = 24;

  const ticks = Array.from({ length: tickCount }, (_, i) => {
    const deg = (i * 360) / tickCount;
    const isCardinal = i % 6 === 0;
    const p1 = polarToCartesian(cx, cy, r - (isCardinal ? 6 : 4), deg);
    const p2 = polarToCartesian(cx, cy, r, deg);
    return { p1, p2, isCardinal };
  });

  const tip = polarToCartesian(cx, cy, r + 1, 0);
  const baseLeft = polarToCartesian(cx, cy, r - 8, -10);
  const baseRight = polarToCartesian(cx, cy, r - 8, 10);
  const pointerPts = `${tip.x.toFixed(1)},${tip.y.toFixed(1)} ${baseLeft.x.toFixed(1)},${baseLeft.y.toFixed(1)} ${baseRight.x.toFixed(1)},${baseRight.y.toFixed(1)}`;

  return (
    <View
      style={[styles.compassWrap, { width: size, height: size }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${directionLabel}${subLabel ? `, ${subLabel}` : ''}`}
    >
      <Svg width={size} height={size}>
        <Circle
          cx={cx}
          cy={cy}
          r={r + 2}
          fill={colors.surfaceCard}
          stroke={colors.hairlineBorderStrong}
          strokeWidth={1}
        />
        {ticks.map((t, idx) => (
          <Line
            key={idx}
            x1={t.p1.x}
            y1={t.p1.y}
            x2={t.p2.x}
            y2={t.p2.y}
            stroke={t.isCardinal ? colors.secondaryText : colors.hairlineBorderStrong}
            strokeWidth={t.isCardinal ? 1.5 : 1}
          />
        ))}
      </Svg>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.compassNeedleOverlay,
          { width: size, height: size, transform: [{ rotate: rotateStr }] },
        ]}
      >
        <Svg width={size} height={size}>
          <Polygon points={pointerPts} fill={colors.emberVermilion} />
        </Svg>
      </Animated.View>

      <View style={styles.compassCenter}>
        <Text style={[styles.compassDir, { color: colors.primaryText }]}>{directionLabel}</Text>
        {subLabel ? <Text style={[styles.compassSub, { color: colors.secondaryText }]}>{subLabel}</Text> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  compassWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  compassNeedleOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  compassCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compassDir: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  compassSub: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
