import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { AppColors, withAlpha } from '../../../core/theme/colors';
import { useFireguard } from '../../../state/FireguardContext';

const SHIELD_LOGO = require('../../../../assets/logo.png');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const WORDMARK_CHARS: ReadonlyArray<{ char: string; isFire: boolean }> = [
  { char: 'F', isFire: true },
  { char: 'I', isFire: true },
  { char: 'R', isFire: true },
  { char: 'E', isFire: true },
  { char: 'G', isFire: false },
  { char: 'U', isFire: false },
  { char: 'A', isFire: false },
  { char: 'R', isFire: false },
  { char: 'D', isFire: false },
];

interface SparkSpec {
  id: number;
  offsetX: number;
  startY: number;
  travelY: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
}

const SPARKS: readonly SparkSpec[] = [
  { id: 0, offsetX: -76, startY: 42, travelY: -105, size: 4, color: '#F05252', delay: 120, duration: 1650 },
  { id: 1, offsetX: -44, startY: 58, travelY: -120, size: 3, color: '#F59E0B', delay: 420, duration: 1500 },
  { id: 2, offsetX: -18, startY: 64, travelY: -110, size: 3.5, color: '#F05252', delay: 780, duration: 1550 },
  { id: 3, offsetX: 16, startY: 62, travelY: -115, size: 3.5, color: '#4ADE80', delay: 260, duration: 1600 },
  { id: 4, offsetX: 48, startY: 54, travelY: -122, size: 3, color: '#4ADE80', delay: 610, duration: 1480 },
  { id: 5, offsetX: 78, startY: 38, travelY: -98, size: 4, color: '#F59E0B', delay: 340, duration: 1700 },
  { id: 6, offsetX: -62, startY: 20, travelY: -92, size: 2.5, color: '#F59E0B', delay: 920, duration: 1450 },
  { id: 7, offsetX: 64, startY: 22, travelY: -94, size: 2.5, color: '#4ADE80', delay: 860, duration: 1520 },
];

const SEGMENT_COUNT = 20;
const STAGE_SIZE = 236;
const STAGE_CENTER = STAGE_SIZE / 2;

export const SplashScreenOverlay: React.FC = () => {
  const { locale } = useFireguard();
  const [visible, setVisible] = useState(true);
  const [bootPct, setBootPct] = useState(0);

  // Master container exit warp (zoom-through portal + dissolve)
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const stageExitScale = useRef(new Animated.Value(1)).current;

  // Viewfinder corner brackets snap-in
  const bracketScale = useRef(new Animated.Value(1.34)).current;
  const bracketOpacity = useRef(new Animated.Value(0)).current;

  // Shield hero entrance + gentle levitation + metallic sheen sweep
  const shieldOpacity = useRef(new Animated.Value(0)).current;
  const shieldScale = useRef(new Animated.Value(0.42)).current;
  const shieldFloatY = useRef(new Animated.Value(0)).current;
  const sheenX = useRef(new Animated.Value(-160)).current;

  // Laser horizon thermal scan line
  const scanLineY = useRef(new Animated.Value(-88)).current;
  const scanLineOpacity = useRef(new Animated.Value(0)).current;

  // Counter-rotating orbital satellite rings
  const outerOrbitRot = useRef(new Animated.Value(0)).current;
  const innerOrbitRot = useRef(new Animated.Value(0)).current;
  const ringsOpacity = useRef(new Animated.Value(0)).current;

  // Expanding sonar shockwaves
  const pulse1 = useRef(new Animated.Value(0)).current;
  const pulse2 = useRef(new Animated.Value(0)).current;

  // Rising micro-sparks (ember + bio lime)
  const sparkProgs = useRef(SPARKS.map(() => new Animated.Value(0))).current;

  // Staggered letter-by-letter kinetic wordmark ("FIREGUARD")
  const charOpacities = useRef(WORDMARK_CHARS.map(() => new Animated.Value(0))).current;
  const charOffsets = useRef(WORDMARK_CHARS.map(() => new Animated.Value(16))).current;
  const charScales = useRef(WORDMARK_CHARS.map(() => new Animated.Value(0.76))).current;

  // Telemetry HUD & footer fade
  const hudOpacity = useRef(new Animated.Value(0)).current;
  const hudTranslateY = useRef(new Animated.Value(12)).current;

  // Precompute 36 outer compass ticks SVG lines
  const compassTicks = useMemo(() => {
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
    const rOuter = 108;
    for (let i = 0; i < 36; i++) {
      const rad = (i * 10 * Math.PI) / 180;
      const major = i % 9 === 0;
      const rInner = major ? rOuter - 8 : i % 3 === 0 ? rOuter - 5 : rOuter - 3;
      lines.push({
        x1: STAGE_CENTER + rInner * Math.cos(rad),
        y1: STAGE_CENTER + rInner * Math.sin(rad),
        x2: STAGE_CENTER + rOuter * Math.cos(rad),
        y2: STAGE_CENTER + rOuter * Math.sin(rad),
        major,
      });
    }
    return lines;
  }, []);

  useEffect(() => {
    // 1. Tactical viewfinder lock-on + Shield elastic ignition entrance
    Animated.parallel([
      Animated.timing(bracketOpacity, {
        toValue: 1,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(bracketScale, {
        toValue: 1,
        damping: 13,
        stiffness: 190,
        mass: 0.75,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(ringsOpacity, {
        toValue: 1,
        duration: 520,
        delay: 100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(shieldOpacity, {
        toValue: 1,
        duration: 380,
        delay: 80,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(shieldScale, {
        toValue: 1,
        damping: 10,
        stiffness: 185,
        mass: 0.72,
        delay: 80,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    // 2. Diagonal metallic light sheen glint across the shield
    Animated.sequence([
      Animated.delay(480),
      Animated.timing(sheenX, {
        toValue: 165,
        duration: 760,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.delay(620),
      Animated.timing(sheenX, {
        toValue: -165,
        duration: 0,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(sheenX, {
        toValue: 165,
        duration: 780,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    // 3. Laser thermal horizon scan sweep across radar stage
    const scanLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(220),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(scanLineOpacity, {
              toValue: 0.9,
              duration: 180,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.delay(860),
            Animated.timing(scanLineOpacity, {
              toValue: 0,
              duration: 240,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
          Animated.timing(scanLineY, {
            toValue: 88,
            duration: 1280,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.timing(scanLineY, {
          toValue: -88,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    scanLoop.start();

    // 4. Gentle zero-gravity shield levitation
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(shieldFloatY, {
          toValue: -5,
          duration: 1150,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(shieldFloatY, {
          toValue: 4,
          duration: 1150,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    floatLoop.start();

    // 5. Counter-rotating orbital satellite rings
    const outerLoop = Animated.loop(
      Animated.timing(outerOrbitRot, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    );
    const innerLoop = Animated.loop(
      Animated.timing(innerOrbitRot, {
        toValue: 1,
        duration: 5400,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    );
    outerLoop.start();
    innerLoop.start();

    // 6. Staggered expanding sonar shockwave rings
    const pulseLoop1 = Animated.loop(
      Animated.timing(pulse1, {
        toValue: 1,
        duration: 1900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    );
    const pulseLoop2 = Animated.loop(
      Animated.sequence([
        Animated.delay(950),
        Animated.timing(pulse2, {
          toValue: 1,
          duration: 1900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    pulseLoop1.start();
    pulseLoop2.start();

    // 7. Rising ember & bio micro-sparks
    const sparkLoops = SPARKS.map((sp, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(sp.delay),
          Animated.timing(sparkProgs[idx], {
            toValue: 1,
            duration: sp.duration,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(sparkProgs[idx], {
            toValue: 0,
            duration: 0,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ),
    );
    sparkLoops.forEach((l) => l.start());

    // 8. Staggered kinetic letter-by-letter reveal for "FIREGUARD"
    const charAnims = WORDMARK_CHARS.map((_, idx) =>
      Animated.sequence([
        Animated.delay(280 + idx * 42),
        Animated.parallel([
          Animated.timing(charOpacities[idx], {
            toValue: 1,
            duration: 240,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(charOffsets[idx], {
            toValue: 0,
            damping: 12,
            stiffness: 240,
            mass: 0.65,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(charScales[idx], {
            toValue: 1,
            damping: 11,
            stiffness: 250,
            mass: 0.65,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
    );
    Animated.parallel(charAnims).start();

    // 9. Bottom telemetry boot HUD entrance
    Animated.parallel([
      Animated.timing(hudOpacity, {
        toValue: 1,
        duration: 420,
        delay: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(hudTranslateY, {
        toValue: 0,
        duration: 440,
        delay: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    // 10. Live 0% -> 100% satellite telemetry counter
    const bootStart = Date.now();
    const bootDuration = 2550;
    const pctInterval = setInterval(() => {
      const elapsed = Date.now() - bootStart;
      const t = Math.min(1, Math.max(0, (elapsed - 160) / bootDuration));
      // Smooth cubic ease-in-out curve for realistic telemetry lock-on
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const nextPct = Math.min(100, Math.round(eased * 100));
      setBootPct(nextPct);
      if (t >= 1) {
        clearInterval(pctInterval);
      }
    }, 45);

    // 11. Cinematic Portal Zoom-Through Exit after 3.05s
    const exitTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(stageExitScale, {
          toValue: 1.26,
          duration: 460,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0,
          duration: 460,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start(() => {
        scanLoop.stop();
        floatLoop.stop();
        outerLoop.stop();
        innerLoop.stop();
        pulseLoop1.stop();
        pulseLoop2.stop();
        sparkLoops.forEach((l) => l.stop());
        setVisible(false);
      });
    }, 3050);

    return () => {
      clearInterval(pctInterval);
      clearTimeout(exitTimer);
      scanLoop.stop();
      floatLoop.stop();
      outerLoop.stop();
      innerLoop.stop();
      pulseLoop1.stop();
      pulseLoop2.stop();
      sparkLoops.forEach((l) => l.stop());
    };
  }, [
    bracketOpacity,
    bracketScale,
    charOffsets,
    charOpacities,
    charScales,
    hudOpacity,
    hudTranslateY,
    innerOrbitRot,
    outerOrbitRot,
    overlayOpacity,
    pulse1,
    pulse2,
    ringsOpacity,
    scanLineOpacity,
    scanLineY,
    sheenX,
    shieldFloatY,
    shieldOpacity,
    shieldScale,
    sparkProgs,
    stageExitScale,
  ]);

  if (!visible) return null;

  const spinClockwise = outerOrbitRot.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const spinCounter = innerOrbitRot.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });

  const ring1Scale = pulse1.interpolate({
    inputRange: [0, 1],
    outputRange: [0.52, 1.52],
  });
  const ring1Opacity = pulse1.interpolate({
    inputRange: [0, 0.22, 1],
    outputRange: [0, 0.42, 0],
  });

  const ring2Scale = pulse2.interpolate({
    inputRange: [0, 1],
    outputRange: [0.52, 1.52],
  });
  const ring2Opacity = pulse2.interpolate({
    inputRange: [0, 0.22, 1],
    outputRange: [0, 0.34, 0],
  });

  const isId = locale === 'id';
  const isReady = bootPct >= 96;
  const bootStatusLabel =
    bootPct < 34
      ? isId
        ? 'MENGHUBUNGKAN SATELIT NASA FIRMS...'
        : 'LINKING NASA FIRMS VIIRS/MODIS...'
      : bootPct < 68
        ? isId
          ? 'KALIBRASI SENSOR UDARA ECMWF CAMS...'
          : 'CALIBRATING ECMWF CAMS SENSORS...'
        : bootPct < 96
          ? isId
            ? 'MEMINDAI GRID TERMAL INDONESIA...'
            : 'SCANNING INDONESIA THERMAL GRID...'
          : isId
            ? 'SISTEM AKTIF • TELEMETRI SIAP'
            : 'SYSTEM LOCKED • TELEMETRY READY';

  const activeSegments = Math.round((bootPct / 100) * SEGMENT_COUNT);
  const progressAccent = isReady
    ? AppColors.signalLime
    : bootPct >= 50
      ? AppColors.amberGold
      : AppColors.emberVermilion;

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.overlay, { opacity: overlayOpacity }]}
    >
      {/* Dual-tone Ambient Backdrop Glows (Ember Left + Bio Lime Right) */}
      <View style={styles.ambientEmberGlow} />
      <View style={styles.ambientLimeGlow} />

      <Animated.View
        style={[
          styles.centerStage,
          { transform: [{ scale: stageExitScale }] },
        ]}
      >
        {/* Orbital Radar + Shield Viewfinder Stage */}
        <View style={styles.radarStage}>
          {/* Tactical HUD Viewfinder Corner Brackets */}
          <Animated.View
            style={[
              styles.bracketsBox,
              {
                opacity: bracketOpacity,
                transform: [{ scale: bracketScale }],
              },
            ]}
          >
            <View style={[styles.cornerBracket, styles.bracketTL]} />
            <View style={[styles.cornerBracket, styles.bracketTR]} />
            <View style={[styles.cornerBracket, styles.bracketBL]} />
            <View style={[styles.cornerBracket, styles.bracketBR]} />
          </Animated.View>

          {/* Expanding Sonar Shockwaves */}
          <Animated.View
            style={[
              styles.pulseRing,
              {
                borderColor: withAlpha(AppColors.emberVermilion, 0.65),
                transform: [{ scale: ring1Scale }],
                opacity: ring1Opacity,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pulseRing,
              {
                borderColor: withAlpha(AppColors.signalLime, 0.55),
                transform: [{ scale: ring2Scale }],
                opacity: ring2Opacity,
              },
            ]}
          />

          {/* Outer Clockwise Precision Compass Ring + Orbiting Signal Lime Satellite */}
          <Animated.View
            style={[
              styles.orbitLayer,
              {
                opacity: ringsOpacity,
                transform: [{ rotate: spinClockwise }],
              },
            ]}
          >
            <Svg width={STAGE_SIZE} height={STAGE_SIZE}>
              <Circle
                cx={STAGE_CENTER}
                cy={STAGE_CENTER}
                r={108}
                stroke="rgba(255,255,255,0.08)"
                strokeWidth={1}
                fill="none"
              />
              {compassTicks.map((tk, idx) => (
                <Line
                  key={idx}
                  x1={tk.x1}
                  y1={tk.y1}
                  x2={tk.x2}
                  y2={tk.y2}
                  stroke={
                    tk.major ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.16)'
                  }
                  strokeWidth={tk.major ? 1.6 : 1}
                />
              ))}
              {/* Active Orbital Arc Highlight */}
              <Path
                d={`M ${STAGE_CENTER} ${STAGE_CENTER - 108} A 108 108 0 0 1 ${STAGE_CENTER + 93.5} ${STAGE_CENTER - 54}`}
                stroke={AppColors.signalLime}
                strokeWidth={2}
                strokeLinecap="round"
                fill="none"
              />
              {/* Orbiting Bio-Satellite Beacon Node */}
              <Circle
                cx={STAGE_CENTER}
                cy={STAGE_CENTER - 108}
                r={4}
                fill={AppColors.signalLime}
              />
              <Circle
                cx={STAGE_CENTER}
                cy={STAGE_CENTER - 108}
                r={7.5}
                fill={withAlpha(AppColors.signalLime, 0.25)}
              />
            </Svg>
          </Animated.View>

          {/* Inner Counter-Clockwise Dashed Thermal Orbit + Ember Node */}
          <Animated.View
            style={[
              styles.orbitLayer,
              {
                opacity: ringsOpacity,
                transform: [{ rotate: spinCounter }],
              },
            ]}
          >
            <Svg width={STAGE_SIZE} height={STAGE_SIZE}>
              <Circle
                cx={STAGE_CENTER}
                cy={STAGE_CENTER}
                r={82}
                stroke="rgba(255,255,255,0.14)"
                strokeWidth={1.2}
                strokeDasharray="5 7"
                fill="none"
              />
              {/* Thermal Sweep Arc */}
              <Path
                d={`M ${STAGE_CENTER} ${STAGE_CENTER + 82} A 82 82 0 0 1 ${STAGE_CENTER - 82} ${STAGE_CENTER}`}
                stroke={AppColors.emberVermilion}
                strokeWidth={2}
                strokeLinecap="round"
                fill="none"
              />
              {/* Orbiting Thermal Sensor Beacon */}
              <Circle
                cx={STAGE_CENTER}
                cy={STAGE_CENTER + 82}
                r={3.5}
                fill={AppColors.emberVermilion}
              />
              <Circle
                cx={STAGE_CENTER}
                cy={STAGE_CENTER + 82}
                r={7}
                fill={withAlpha(AppColors.emberVermilion, 0.25)}
              />
            </Svg>
          </Animated.View>

          {/* Rising Floating Ember & Bio Micro-Sparks */}
          {SPARKS.map((sp, idx) => {
            const sparkY = sparkProgs[idx].interpolate({
              inputRange: [0, 1],
              outputRange: [sp.startY, sp.startY + sp.travelY],
            });
            const sparkOp = sparkProgs[idx].interpolate({
              inputRange: [0, 0.2, 0.75, 1],
              outputRange: [0, 0.9, 0.65, 0],
            });
            const sparkSc = sparkProgs[idx].interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0.5, 1.15, 0.4],
            });

            return (
              <Animated.View
                key={sp.id}
                style={[
                  styles.sparkDot,
                  {
                    width: sp.size,
                    height: sp.size,
                    borderRadius: sp.size / 2,
                    backgroundColor: sp.color,
                    opacity: sparkOp,
                    transform: [
                      { translateX: sp.offsetX },
                      { translateY: sparkY },
                      { scale: sparkSc },
                    ],
                  },
                ]}
              />
            );
          })}

          {/* Hero FIREGUARD Shield with Levitation & Diagonal Specular Sheen */}
          <Animated.View
            style={[
              styles.shieldContainer,
              {
                opacity: shieldOpacity,
                transform: [
                  { translateY: shieldFloatY },
                  { scale: shieldScale },
                ],
              },
            ]}
          >
            <Image
              source={SHIELD_LOGO}
              style={styles.shieldImage}
              resizeMode="contain"
            />
            <Animated.View
              style={[
                styles.sheenBar,
                {
                  transform: [{ translateX: sheenX }, { rotate: '24deg' }],
                },
              ]}
            />
          </Animated.View>

          {/* Horizontal Laser Thermal Scan Beam */}
          <Animated.View
            style={[
              styles.scanBeamWrap,
              {
                opacity: scanLineOpacity,
                transform: [{ translateY: scanLineY }],
              },
            ]}
          >
            <View style={styles.scanBeamGlow} />
            <View style={styles.scanBeamCore} />
          </Animated.View>
        </View>

        {/* Kinetic Staggered Letter-by-Letter Wordmark: FIRE + GUARD */}
        <View style={styles.wordmarkRow}>
          {WORDMARK_CHARS.map((item, idx) => (
            <Animated.Text
              key={`${item.char}-${idx}`}
              style={[
                styles.wordmarkChar,
                item.isFire ? styles.wordmarkFire : styles.wordmarkGuard,
                {
                  opacity: charOpacities[idx],
                  transform: [
                    { translateY: charOffsets[idx] },
                    { scale: charScales[idx] },
                  ],
                },
              ]}
            >
              {item.char}
            </Animated.Text>
          ))}
        </View>

        {/* Haulix Satellite Intelligence Pill Tag */}
        <Animated.View
          style={[
            styles.taglinePill,
            {
              opacity: hudOpacity,
              transform: [{ translateY: hudTranslateY }],
            },
          ]}
        >
          <View
            style={[
              styles.liveDot,
              {
                backgroundColor: isReady
                  ? AppColors.signalLime
                  : AppColors.amberGold,
              },
            ]}
          />
          <Text style={styles.taglineText}>
            {isId
              ? 'INTELIJEN SATELIT TERMAL & UDARA'
              : 'THERMAL & AIR SATELLITE INTELLIGENCE'}
          </Text>
        </Animated.View>

        {/* Segmented Haulix Telemetry Boot Matrix + Live Percentage */}
        <Animated.View
          style={[
            styles.telemetryHudCard,
            {
              opacity: hudOpacity,
              transform: [{ translateY: hudTranslateY }],
            },
          ]}
        >
          <View style={styles.hudHeaderRow}>
            <Text
              style={[
                styles.statusText,
                isReady && { color: AppColors.signalLime },
              ]}
              numberOfLines={1}
            >
              {bootStatusLabel}
            </Text>
            <Text style={[styles.pctText, { color: progressAccent }]}>
              {String(bootPct).padStart(2, '0')}%
            </Text>
          </View>

          <View style={styles.segmentsRow}>
            {Array.from({ length: SEGMENT_COUNT }).map((_, i) => {
              const lit = i < activeSegments;
              return (
                <View
                  key={i}
                  style={[
                    styles.segmentCell,
                    lit && { backgroundColor: progressAccent },
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.hudMetaRow}>
            <Text style={styles.subCoords}>NASA FIRMS • ECMWF CAMS</Text>
            <Text style={styles.subCoords}>94.5°E – 141.2°E • IDN</Text>
          </View>
        </Animated.View>
      </Animated.View>

      {/* Pinned Signature Footer */}
      <Animated.View style={[styles.bottomBrandWrap, { opacity: hudOpacity }]}>
        <View style={styles.bottomBrandLine} />
        <Text style={styles.poweredBy}>POWERED BY RYNARS</Text>
        <View style={styles.bottomBrandLine} />
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: AppColors.bgCanvas,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 9999,
  },
  ambientEmberGlow: {
    position: 'absolute',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(240, 82, 82, 0.055)',
    transform: [{ translateX: -75 }, { translateY: -60 }],
  },
  ambientLimeGlow: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(74, 222, 128, 0.045)',
    transform: [{ translateX: 80 }, { translateY: -35 }],
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 24,
  },
  radarStage: {
    width: STAGE_SIZE,
    height: STAGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bracketsBox: {
    position: 'absolute',
    top: 8,
    right: 8,
    bottom: 8,
    left: 8,
  },
  cornerBracket: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderColor: 'rgba(255, 255, 255, 0.24)',
  },
  bracketTL: {
    top: 0,
    left: 0,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderTopLeftRadius: 4,
  },
  bracketTR: {
    top: 0,
    right: 0,
    borderTopWidth: 1.5,
    borderRightWidth: 1.5,
    borderTopRightRadius: 4,
  },
  bracketBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 1.5,
    borderLeftWidth: 1.5,
    borderBottomLeftRadius: 4,
  },
  bracketBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomRightRadius: 4,
  },
  pulseRing: {
    position: 'absolute',
    width: 164,
    height: 164,
    borderRadius: 82,
    borderWidth: 1.2,
  },
  orbitLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: STAGE_SIZE,
    height: STAGE_SIZE,
  },
  sparkDot: {
    position: 'absolute',
  },
  shieldContainer: {
    width: 124,
    height: 124,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  shieldImage: {
    width: 112,
    height: 112,
  },
  sheenBar: {
    position: 'absolute',
    top: -30,
    width: 28,
    height: 190,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  scanBeamWrap: {
    position: 'absolute',
    width: 176,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanBeamGlow: {
    position: 'absolute',
    width: '100%',
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(74, 222, 128, 0.14)',
  },
  scanBeamCore: {
    width: '100%',
    height: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(74, 222, 128, 0.85)',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    gap: 2,
  },
  wordmarkChar: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 2.2,
  },
  wordmarkFire: {
    color: '#F97316',
  },
  wordmarkGuard: {
    color: AppColors.pureWhite,
  },
  taglinePill: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorderStrong,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  taglineText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1.3,
    color: AppColors.secondaryText,
  },
  telemetryHudCard: {
    marginTop: 22,
    width: 286,
    backgroundColor: AppColors.surfaceCard,
    borderWidth: 1,
    borderColor: AppColors.hairlineBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  hudHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 9,
  },
  statusText: {
    flex: 1,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: AppColors.secondaryText,
  },
  pctText: {
    fontSize: 11,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  segmentsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 6,
  },
  segmentCell: {
    flex: 1,
    height: '100%',
    borderRadius: 2,
    backgroundColor: AppColors.surfaceElevated,
  },
  hudMetaRow: {
    marginTop: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subCoords: {
    fontSize: 8.5,
    fontWeight: '600',
    letterSpacing: 0.9,
    color: AppColors.tertiaryText,
    fontVariant: ['tabular-nums'],
  },
  bottomBrandWrap: {
    position: 'absolute',
    bottom: 28,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  bottomBrandLine: {
    width: 22,
    height: 1,
    backgroundColor: AppColors.hairlineBorderStrong,
  },
  poweredBy: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2.2,
    color: AppColors.secondaryText,
  },
});
