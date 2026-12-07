import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavScaffold } from './src/features/shared/widgets/AppNavScaffold';
import { FireguardProvider } from './src/state/FireguardContext';

export default function App() {
  return (
    <SafeAreaProvider>
      <FireguardProvider>
        <StatusBar style="light" />
        <AppNavScaffold />
      </FireguardProvider>
    </SafeAreaProvider>
  );
}
