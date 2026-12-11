import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppThemeProvider, useAppTheme } from './src/core/theme/AppThemeContext';
import { AppNavScaffold } from './src/features/shared/widgets/AppNavScaffold';
import { SplashScreenOverlay } from './src/features/shared/widgets/SplashScreenOverlay';
import { FireguardProvider } from './src/state/FireguardContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <FireguardProvider>
          <ThemedApp />
        </FireguardProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}

function ThemedApp() {
  const { mode } = useAppTheme();
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <AppNavScaffold />
      <SplashScreenOverlay />
    </>
  );
}
