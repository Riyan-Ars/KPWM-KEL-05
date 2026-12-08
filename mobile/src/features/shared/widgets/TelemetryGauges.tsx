import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import { AppColors, withAlpha } from '../../../core/theme/colors';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180.0;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function useAnimatedRatio(target: number, duration = 680): number {
  const clampedTarget = Math.max(0, Math.min(1, target));
  const animRef = useRef(new Animated.Value(0)).current;
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const id = animRef.addListener(({ value }) => {
      setCurrent(value);
    });
    Animated.timing(animRef, {
      toValue: clampedTarget,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => {
      animRef.removeListener(id);
    };
  }, [animRef, clampedTarget, duration]);

  return current;
}

export interface RadialArcGaugeProps {
  title: string;
  topRightTag?: string;
  valueText: string;
  unitText: string;
  progress: number; // 0..1
  accentColor?: string;
  size?: number;
}

export const RadialArcGauge: React.FC<RadialArcGaugeProps> = ({
  title,
  topRightTag,
  valueText,
  unitText,
  progress,
  accentColor = AppColors.signalLime,
  size = 118,
}) => {
  const animated = useAnimatedRatio(progress, 720);
  const cx = size / 2;
  const cy = size / 2 + 4;
  const r = size / 2 - 13;

  const startDeg = -125;
  const sweepDeg = 250;
  const endDeg = startDeg + sweepDeg;
  const activeEndDeg = startDeg + sweepDeg * animated;

  const trackPath = describeArc(cx, cy, r, startDeg, endDeg);
  const activePath =
    animated > 0.01 ? describeArc(cx, cy, r, startDeg, activeEndDeg) : '';

  const needleTip = polarToCartesian(cx, cy, r - 9, activeEndDeg);
  const tickCount = 21;
  const ticks = Array.from({ length: tickCount }, (_, i) => {
    const deg = startDeg + (i / (tickCount - 1)) * sweepDeg;
    const isMajor = i % 5 === 0;
    const p1 = polarToCartesian(cx, cy, r + 5, deg);
    const p2 = polarToCartesian(cx, cy, r + (isMajor ? 9 : 7), deg);
    const active = deg <= activeEndDeg;
    return { p1, p2, isMajor, active };
  });

  // Animate numeric text when valueText is purely numeric
  const parsedNum = Number(valueText);
  const targetRatio = Math.max(0.0001, Math.min(1, progress));
  const displayedText =
    !Number.isNaN(parsedNum) && valueText.trim() !== ''
      ? valueText.includes('.')
        ? ((parsedNum * animated) / targetRatio).toFixed(1)
        : String(Math.round((parsedNum * animated) / targetRatio))
      : valueText;

  return (
    <View style={styles.gaugeTile}>
      <View style={styles.tileHeader}>
        <Text style={styles.tileTitle} numberOfLines={1}>
          {title}
        </Text>
        {topRightTag ? (
          <Text style={styles.tileTag} numberOfLines={1}>
            {topRightTag}
          </Text>
        ) : null}
      </View>

      <View style={styles.svgCenter}>
        <Svg width={size} height={size}>
          {ticks.map((t, idx) => (
            <Line
              key={idx}
              x1={t.p1.x}
              y1={t.p1.y}
              x2={t.p2.x}
              y2={t.p2.y}
              stroke={t.active ? withAlpha(accentColor, 0.78) : 'rgba(255,255,255,0.16)'}
              strokeWidth={t.isMajor ? 1.5 : 1}
              strokeLinecap="round"
            />
          ))}

          <Path
            d={trackPath}
            stroke="#2B2E36"
            strokeWidth={7}
            strokeLinecap="round"
            fill="none"
          />

          {activePath ? (
            <Path
              d={activePath}
              stroke={accentColor}
              strokeWidth={7}
              strokeLinecap="round"
              fill="none"
            />
          ) : null}

          <Line
            x1={cx}
            y1={cy}
            x2={needleTip.x}
            y2={needleTip.y}
            stroke={accentColor}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
          <Circle
            cx={cx}
            cy={cy}
            r={4.5}
            fill={AppColors.surfaceElevated}
            stroke={accentColor}
            strokeWidth={2}
          />
        </Svg>

        <View style={[styles.radialReadout, { top: cy + 12 }]}>
          <Text style={styles.gaugeValue}>{displayedText}</Text>
          <Text style={styles.gaugeUnit}>{unitText}</Text>
        </View>
      </View>
    </View>
  );
};

export interface LiquidCircleGaugeProps {
  title: string;
  topRightTag?: string;
  valueText: string;
  unitText: string;
  fillRatio: number; // 0..1
  fillColor?: string;
  size?: number;
}

export const LiquidCircleGauge: React.FC<LiquidCircleGaugeProps> = ({
  title,
  topRightTag,
  valueText,
  unitText,
  fillRatio,
  fillColor = AppColors.amberGold,
  size = 118,
}) => {
  const targetClamped = Math.max(0.06, Math.min(0.96, fillRatio));
  const animated = useAnimatedRatio(targetClamped, 760);
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size / 2 - 8;
  const innerR = outerR - 5;
  const innerTop = cy - innerR;
  const innerDiam = innerR * 2;
  const liquidTopY = innerTop + innerDiam * (1 - animated);
  const liquidH = innerDiam * animated + 4;

  return (
    <View style={styles.gaugeTile}>
      <View style={styles.tileHeader}>
        <Text style={styles.tileTitle} numberOfLines={1}>
          {title}
        </Text>
        {topRightTag ? (
          <Text style={styles.tileTag} numberOfLines={1}>
            {topRightTag}
          </Text>
        ) : null}
      </View>

      <View style={styles.svgCenter}>
        <Svg width={size} height={size}>
          <Defs>
            <ClipPath id="liquidClip">
              <Circle cx={cx} cy={cy} r={innerR} />
            </ClipPath>
          </Defs>

          <Circle
            cx={cx}
            cy={cy}
            r={outerR}
            stroke="rgba(255,255,255,0.12)"
            strokeWidth={1.5}
            fill="#17191E"
          />

          <G clipPath="url(#liquidClip)">
            <Rect
              x={cx - innerR}
              y={liquidTopY}
              width={innerDiam}
              height={liquidH}
              fill={withAlpha(fillColor, 0.72)}
            />
            <Line
              x1={cx - innerR}
              y1={liquidTopY}
              x2={cx + innerR}
              y2={liquidTopY}
              stroke={fillColor}
              strokeWidth={2}
            />
          </G>
        </Svg>

        <View style={styles.liquidCenterText}>
          <Text style={styles.liquidVal}>{valueText}</Text>
          <Text style={styles.liquidUnit}>{unitText}</Text>
        </View>
      </View>
    </View>
  );
};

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

  // Pointer drawn at 0 deg (top) and rotated smoothly by Animated.View
  const tip = polarToCartesian(cx, cy, r + 1, 0);
  const baseLeft = polarToCartesian(cx, cy, r - 8, -10);
  const baseRight = polarToCartesian(cx, cy, r - 8, 10);
  const pointerPts = `${tip.x.toFixed(1)},${tip.y.toFixed(1)} ${baseLeft.x.toFixed(1)},${baseLeft.y.toFixed(1)} ${baseRight.x.toFixed(1)},${baseRight.y.toFixed(1)}`;

  return (
    <View style={[styles.compassWrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={cx}
          cy={cy}
          r={r + 2}
          fill="rgba(20, 22, 26, 0.94)"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={1}
        />
        {ticks.map((t, idx) => (
          <Line
            key={idx}
            x1={t.p1.x}
            y1={t.p1.y}
            x2={t.p2.x}
            y2={t.p2.y}
            stroke={t.isCardinal ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.2)'}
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
          <Polygon points={pointerPts} fill={AppColors.emberVermilion} />
        </Svg>
      </Animated.View>

      <View style={styles.compassCenter}>
        <Text style={styles.compassDir}>{directionLabel}</Text>
        {subLabel ? <Text style={styles.compassSub}>{subLabel}</Text> : null}
      </View>
    </View>
  );
};

export const SegmentedProgressBar: React.FC<{
  label: string;
  rightValue: string;
  ratio: number;
  color?: string;
}> = ({ label, rightValue, ratio, color = AppColors.amberGold }) => {
  const clamped = Math.max(0.04, Math.min(1, ratio));
  const animated = useAnimatedRatio(clamped, 600);

  return (
    <View style={styles.segWrap}>
      <View style={styles.segTopRow}>
        <Text style={styles.segLabel}>{label}</Text>
        <Text style={styles.segVal}>{rightValue}</Text>
      </View>
      <View style={styles.segTrack}>
        <View
          style={[
            styles.segFill,
            { width: `${Math.round(animated * 100)}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  gaugeTile: {
    flex: 1,
    backgroundColor: AppColors.surfaceElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    padding: 12,
  },
  tileHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  tileTitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: AppColors.secondaryText,
    flex: 1,
  },
  tileTag: {
    fontSize: 10.5,
    fontWeight: '500',
    color: AppColors.tertiaryText,
    fontVariant: ['tabular-nums'],
  },
  svgCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  radialReadout: {
    position: 'absolute',
    alignItems: 'center',
  },
  gaugeValue: {
    fontSize: 18,
    fontWeight: '800',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
    lineHeight: 20,
  },
  gaugeUnit: {
    fontSize: 10,
    fontWeight: '600',
    color: AppColors.secondaryText,
  },
  liquidCenterText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liquidVal: {
    fontSize: 19,
    fontWeight: '800',
    color: AppColors.pureWhite,
    fontVariant: ['tabular-nums'],
  },
  liquidUnit: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.82)',
    marginTop: 1,
  },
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
    color: AppColors.primaryText,
    letterSpacing: 0.5,
  },
  compassSub: {
    fontSize: 9,
    fontWeight: '600',
    color: AppColors.secondaryText,
    fontVariant: ['tabular-nums'],
  },
  segWrap: {
    width: '100%',
  },
  segTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  segLabel: {
    fontSize: 11.5,
    color: AppColors.secondaryText,
    fontWeight: '500',
  },
  segVal: {
    fontSize: 11.5,
    color: AppColors.primaryText,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  segTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2A2E37',
    overflow: 'hidden',
  },
  segFill: {
    height: '100%',
    borderRadius: 3,
  },
});
