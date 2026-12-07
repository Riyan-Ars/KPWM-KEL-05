import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveExpoDevHost(): string | null {
  const rawHostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost ??
    null;

  if (!rawHostUri || typeof rawHostUri !== 'string') {
    return null;
  }

  // Strip protocol if present and extract hostname without port
  const withoutProto = rawHostUri.replace(/^[a-zA-Z]+:\/\//, '');
  const hostPort = withoutProto.split('/')[0]?.trim();
  const host = hostPort?.split(':')[0];
  if (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.exp.direct')
  ) {
    return null;
  }
  return hostPort ?? null;
}

export const AppConfig = {
  get defaultBaseUrl(): string {
    const envUrl = process.env.EXPO_PUBLIC_API_URL;
    if (envUrl && envUrl.trim().length > 0) {
      return envUrl.trim().replace(/\/+$/, '');
    }

    if (Platform.OS === 'web') {
      // Web is served by the same host as the API (Metro dev server or hosted gateway).
      return '/api/v1';
    }

    // Expo Go on a phone: the API is embedded in the Metro dev server (same host:port)
    const devHostPort = resolveExpoDevHost();
    if (devHostPort) {
      return `http://${devHostPort}/api/v1`;
    }

    if (Platform.OS === 'android') {
      // Android Emulator uses 10.0.2.2 to access the host development machine
      return 'http://10.0.2.2:8081/api/v1';
    }

    return 'http://localhost:8081/api/v1';
  },

  requestTimeoutMs: 15_000,
  maxRetries: 1,
} as const;
