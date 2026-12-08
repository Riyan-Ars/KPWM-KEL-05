import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Line,
  Path,
  Polygon,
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
  size = 116,
}) => {
  const animated = useAnimatedRatio(progress, 700);
  const svgH = size + 6;
  const cx = size / 2;
  const cy = size / 2 + 2;
  const r = size / 2 - 14;

  const startDeg = -126;
  const sweepDeg = 252;
  const endDeg = startDeg + sweepDeg;
  const activeEndDeg = startDeg + sweepDeg * animated;

  const trackPath = describeArc(cx, cy, r, startDeg, endDeg);
  const activePath =
    animated > 0.01 ? describeArc(cx, cy, r, startDeg, activeEndDeg) : '';

  const needleTip = polarToCartesian(cx, cy, r - 10, activeEndDeg);
  const tickCount = 21;
  const ticks = Array.from({ length: tickCount }, (_, i) => {
    const deg = startDeg + (i / (tickCount - 1)) * sweepDeg;
    const isMajor = i % 5 === 0;
    const p1 = polarToCartesian(cx, cy, r + 5, deg);
    const p2 = polarToCartesian(cx, cy, r + (isMajor ? 9 : 7), deg);
    const active = deg <= activeEndDeg;
    return { p1, p2, isMajor, active };
  });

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
        <Svg width={size} height={svgH}>
          {ticks.map((t, idx) => (
            <Line
              key={idx}
              x1={t.p1.x}
              y1={t.p1.y}
              x2={t.p2.x}
              y2={t.p2.y}
              stroke={t.active ? withAlpha(accentColor, 0.8) : 'rgba(255,255,255,0.15)'}
              strokeWidth={t.isMajor ? 1.5 : 1}
              strokeLinecap="round"
            />
          ))}

          <Path
            d={trackPath}
            stroke="#2B2E36"
            strokeWidth={6.5}
            strokeLinecap="round"
            fill="none"
          />

          {activePath ? (
            <Path
              d={activePath}
              stroke={accentColor}
              strokeWidth={6.5}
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
            r={4}
            fill={AppColors.surfaceElevated}
            stroke={accentColor}
            strokeWidth={2}
          />
        </Svg>

        <View style={[styles.radialReadout, { top: cy + 10 }]}>
          <Text style={styles.gaugeValue}>{displayedText}</Text>
          <Text style={styles.gaugeUnit} numberOfLines={1}>
            {unitText}
          </Text>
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

/**
 * Pure View-clipped circular tank gauge — immune to SVG <ClipPath> ID collisions on Web/PWA.
 */
export const LiquidCircleGauge: React.FC<LiquidCircleGaugeProps> = ({
  title,
  topRightTag,
  valueText,
  unitText,
  fillRatio,
  fillColor = AppColors.amberGold,
  size = 116,
}) => {
  const targetClamped = Math.max(0.12, Math.min(0.94, fillRatio));
  const animated = useAnimatedRatio(targetClamped, 760);

  const outerDiam = size - 12;
  const innerDiam = outerDiam - 10;
  const fillHeight = Math.round(innerDiam * animated);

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

      <View style={[styles.svgCenter, { height: size + 6 }]}>
        {/* Outer Metallic Rim */}
        <View
          style={[
            styles.tankOuterRim,
            {
              width: outerDiam,
              height: outerDiam,
              borderRadius: outerDiam / 2,
            },
          ]}
        >
          {/* Hardware-clipped Circular Tank Interior */}
          <View
            style={[
              styles.tankInnerCircle,
              {
                width: innerDiam,
                height: innerDiam,
                borderRadius: innerDiam / 2,
              },
            ]}
          >
            {/* Subtle Sight-Glass Level Marks */}
            <View style={[styles.tankTick, { top: '25%' }]} />
            <View style={[styles.tankTick, styles.tankTickWide, { top: '50%' }]} />
            <View style={[styles.tankTick, { top: '75%' }]} />

            {/* Rising Liquid Fill */}
            <View
              style={[
                styles.tankLiquidBody,
                {
                  height: fillHeight,
                  backgroundColor: withAlpha(fillColor, 0.58),
                  borderTopColor: fillColor,
                },
              ]}
            />

            {/* Centered Tabular Readout */}
            <View style={styles.liquidCenterText}>
              <Text style={styles.liquidVal}>{valueText}</Text>
              <Text style={styles.liquidUnit} numberOfLines={1}>
                {unitText}
              </Text>
            </View>
          </View>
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
        <Text style={styles.segLabel} numberOfLines={1}>
          {label}
        </Text>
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
    paddingHorizontal: 4,
  },
  gaugeValue: {
    fontSize: 18,
    fontWeight: '800',
    color: AppColors.primaryText,
    fontVariant: ['tabular-nums'],
    lineHeight: 20,
  },
  gaugeUnit: {
    fontSize: 9.5,
    fontWeight: '600',
    color: AppColors.secondaryText,
    marginTop: 1,
  },
  tankOuterRim: {
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.13)',
    backgroundColor: '#15171B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tankInnerCircle: {
    backgroundColor: '#121418',
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tankTick: {
    position: 'absolute',
    right: 8,
    width: 6,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    zIndex: 2,
  },
  tankTickWide: {
    width: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.26)',
  },
  tankLiquidBody: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 2,
  },
  liquidCenterText: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
    paddingHorizontal: 4,
  },
  liquidVal: {
    fontSize: 18,
    fontWeight: '800',
    color: AppColors.pureWhite,
    fontVariant: ['tabular-nums'],
  },
  liquidUnit: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.84)',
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
    gap: 8,
    marginBottom: 6,
  },
  segLabel: {
    flex: 1,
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
