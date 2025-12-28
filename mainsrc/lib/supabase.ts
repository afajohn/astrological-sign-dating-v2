import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

type EnvKey = 'EXPO_PUBLIC_SUPABASE_URL' | 'EXPO_PUBLIC_SUPABASE_ANON_KEY';

const configExtra = Constants?.expoConfig?.extra ?? {};
const manifestExtra =
  Constants?.manifest2?.extra?.expoClient?.extra ?? Constants?.manifest?.extra ?? {};

const fallbackEnvMap: Record<EnvKey, string> = {
  EXPO_PUBLIC_SUPABASE_URL:
    (configExtra.publicSupabaseUrl as string | undefined) ??
    (manifestExtra.publicSupabaseUrl as string | undefined) ??
    '',
  EXPO_PUBLIC_SUPABASE_ANON_KEY:
    (configExtra.publicSupabaseAnonKey as string | undefined) ??
    (manifestExtra.publicSupabaseAnonKey as string | undefined) ??
    '',
};

const getEnvStrict = (key: EnvKey): string => {
  const directValue = process.env[key];
  if (directValue && directValue.trim().length > 0) {
    return directValue;
  }

  const fallbackValue = fallbackEnvMap[key];
  if (fallbackValue && fallbackValue.trim().length > 0) {
    return fallbackValue;
  }

  throw new Error(`Missing required env: ${key}`);
};

const supabaseUrl = getEnvStrict('EXPO_PUBLIC_SUPABASE_URL');
const supabaseAnonKey = getEnvStrict('EXPO_PUBLIC_SUPABASE_ANON_KEY');

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});