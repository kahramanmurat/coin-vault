import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveApiBaseUrl(): string {
  const explicit = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (explicit && explicit.length > 0) return explicit.replace(/\/$/, '');

  if (Platform.OS === 'web') return '';

  const hostUri =
    (Constants.expoConfig as any)?.hostUri ??
    (Constants as any).expoGoConfig?.debuggerHost ??
    (Constants.manifest2 as any)?.extra?.expoClient?.hostUri;

  if (typeof hostUri === 'string' && hostUri.length > 0) {
    const host = hostUri.split(':')[0];
    return `http://${host}:8081`;
  }
  return '';
}

export const clientEnv = {
  apiBaseUrl: resolveApiBaseUrl(),
} as const;

export function serverEnv() {
  const key = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-4-6';
  if (!key || key.startsWith('sk-ant-replace')) {
    throw new Error(
      'ANTHROPIC_API_KEY is not set. Add it to .env and restart the dev server.',
    );
  }
  return { apiKey: key, model };
}
