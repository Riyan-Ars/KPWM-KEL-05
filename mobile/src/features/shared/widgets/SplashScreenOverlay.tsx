import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppColors, withAlpha } from '../../../core/theme/colors';
import { AppTypography } from '../../../core/theme/typography';
import { useFireguard } from '../../../state/FireguardContext';

const SPLASH_LOGO = require('../../../../assets/splash-logo.png');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export const SplashScreenOverlay: React.FC = () => {
  const { locale } = useFireguard();
  const [visible, setVisible] = useState(true);

  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.88)).current;
  const pulse1 = useRef(new Animated.Value(0)).current;
  const pulse2 = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Logo spring entrance + fade
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 52,
        friction: 8,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(subtitleOpacity, {
        toValue: 1,
        duration: 600,
        delay: 220,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    // 2. Staggered tactical radar pulse rings
    const loop1 = Animated.loop(
      Animated.timing(pulse1, {
        toValue: 1,
        duration: 1800,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    );
    const loop2 = Animated.loop(
      Animated.sequence([
        Animated.delay(900),
        Animated.timing(pulse2, {
          toValue: 1,
          duration: 1800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    );
    loop1.start();
    loop2.start();

    // 3. Telemetry initialization bar
    Animated.timing(progress, {
      toValue: 1,
      duration: 2450,
      delay: 180,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();

    // 4. Smooth fade-out after 2.8s
    const timer = setTimeout(() => {
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 420,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start(() => {
        loop1.stop();
        loop2.stop();
        setVisible(false);
      });
    }, 2800);

    return () => {
      clearTimeout(timer);
      loop1.stop();
      loop2.stop();
    };
  }, [logoOpacity, logoScale, overlayOpacity, progress, pulse1, pulse2, subtitleOpacity]);

  if (!visible) return null;

  const ring1Scale = pulse1.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 1.85],
  });
  const ring1Opacity = pulse1.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.45, 0],
  });

  const ring2Scale = pulse2.interpolate({
    inputRange: [0, 1],
    outputRange: [0.65, 1.85],
  });
  const ring2Opacity = pulse2.interpolate({
    inputRange: [0, 0.2, 1],
    outputRange: [0, 0.35, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.overlay, { opacity: overlayOpacity }]}
    >
      <View style={styles.centerStage}>
        {/* Expanding tactical radar rings behind shield */}
        <Animated.View
          style={[
            styles.pulseRing,
            {
              borderColor: withAlpha(AppColors.emberVermilion, 0.7),
              transform: [{ scale: ring1Scale }],
              opacity: ring1Opacity,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.pulseRing,
            {
              borderColor: withAlpha(AppColors.skyCyan, 0.6),
              transform: [{ scale: ring2Scale }],
              opacity: ring2Opacity,
            },
          ]}
        />

        {/* Splash Art Logo + Wordmark */}
        <Animated.View
          style={[
            styles.logoWrap,
            {
              opacity: logoOpacity,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Image
            source={SPLASH_LOGO}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Telemetry Init Bar */}
        <Animated.View style={[styles.footerWrap, { opacity: subtitleOpacity }]}>
          <Text style={[AppTypography.microLabel, styles.statusText]}>
            {locale === 'id'
              ? 'MENYIAPKAN TELEMETRI SATELIT'
              : 'INITIALIZING SATELLITE TELEMETRY'}
          </Text>
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                { transform: [{ scaleX: progress }] },
              ]}
            />
          </View>
          <Text style={styles.subCoords}>NASA FIRMS • OPEN-METEO • INDONESIA</Text>
        </Animated.View>
      </View>

      <Animated.View style={[styles.bottomBrandWrap, { opacity: subtitleOpacity }]}>
        <Text style={styles.poweredBy}>POWERED BY RYNARS</Text>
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
    backgroundColor: AppColors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
  },
  centerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingHorizontal: 32,
  },
  pulseRing: {
    position: 'absolute',
    top: -12,
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 1.5,
  },
  logoWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: 268,
    height: 168,
  },
  footerWrap: {
    marginTop: 28,
    alignItems: 'center',
    width: 220,
  },
  statusText: {
    fontSize: 9.5,
    letterSpacing: 1.4,
    color: AppColors.secondaryText,
    marginBottom: 10,
  },
  progressTrack: {
    width: '100%',
    height: 2,
    borderRadius: 1,
    backgroundColor: AppColors.surfaceElevated,
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: '100%',
    backgroundColor: AppColors.emberVermilion,
    transformOrigin: 'left',
  },
  subCoords: {
    marginTop: 10,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: AppColors.tertiaryText,
  },
  bottomBrandWrap: {
    position: 'absolute',
    bottom: 32,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  poweredBy: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2.2,
    color: AppColors.secondaryText,
  },
});
