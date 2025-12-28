import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../supabase';
import { withRetry } from '../utils/retry';

export type DailyCacheType = 'horoscope' | 'quote' | 'insight';

type FetchDailyCacheParams = {
  sign: string | null | undefined;
  type: DailyCacheType;
  date?: string;
};

type DailyCacheRecord = {
  content: string;
  date: string;
  type: DailyCacheType;
};

type FetchMostRecentParams = {
  sign: string | null | undefined;
  type: DailyCacheType;
  beforeOrEqualDate?: string;
};

export type DailyGuidanceResult = DailyCacheRecord & {
  source: 'current-remote' | 'fallback-remote' | 'fallback-device';
};

const getTodayIsoDate = (): string => {
  return new Date().toISOString().split('T')[0];
};

const normalizeSign = (sign: string): string => {
  if (!sign) {
    return '';
  }
  const trimmed = sign.trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
};

const GUIDANCE_CACHE_PREFIX = 'daily-guidance';

type GuidanceCacheEntry = {
  content: string;
  date: string;
  cachedAt: string;
};

const buildCacheKey = (sign: string, date: string): string => {
  return `${GUIDANCE_CACHE_PREFIX}:${normalizeSign(sign)}:${date}`;
};

const buildCachePrefix = (sign: string): string => {
  return `${GUIDANCE_CACHE_PREFIX}:${normalizeSign(sign)}:`;
};

const normalizeRecord = (
  record: { content?: string | null; date?: string | null },
  type: DailyCacheType,
): DailyCacheRecord | null => {
  if (!record) {
    return null;
  }
  const content = typeof record.content === 'string' ? record.content.trim() : '';
  if (!content) {
    return null;
  }
  const date = typeof record.date === 'string' && record.date ? record.date : getTodayIsoDate();
  return { content, date, type };
};

const fetchDailyCacheRecord = async ({ sign, type, date }: FetchDailyCacheParams): Promise<DailyCacheRecord | null> => {
  if (!sign) {
    return null;
  }

  const targetDate = date ?? getTodayIsoDate();
  const normalizedSign = normalizeSign(sign);

  return withRetry(async () => {
    const { data, error } = await supabase
      .from('astrology_daily_cache')
      .select('content,date')
      .eq('sign', normalizedSign)
      .eq('type', type)
      .eq('date', targetDate)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    return normalizeRecord(data as { content?: string | null; date?: string | null }, type);
  });
};

const fetchMostRecentDailyCacheRecord = async ({
  sign,
  type,
  beforeOrEqualDate,
}: FetchMostRecentParams): Promise<DailyCacheRecord | null> => {
  if (!sign) {
    return null;
  }

  const normalizedSign = normalizeSign(sign);

  return withRetry(async () => {
    let query = supabase
      .from('astrology_daily_cache')
      .select('content,date')
      .eq('sign', normalizedSign)
      .eq('type', type)
      .order('date', { ascending: false })
      .limit(1);

    if (beforeOrEqualDate) {
      query = query.lte('date', beforeOrEqualDate);
    }

    const { data, error } = await query.maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    return normalizeRecord(data as { content?: string | null; date?: string | null }, type);
  });
};

export const fetchDailyCacheEntry = async ({ sign, type, date }: FetchDailyCacheParams): Promise<string | null> => {
  const record = await fetchDailyCacheRecord({ sign, type, date });
  return record?.content ?? null;
};

export const getDailyGuidanceForSign = async (sign: string | null | undefined, date?: string): Promise<string | null> => {
  return fetchDailyCacheEntry({
    sign: sign ?? null,
    date,
    type: 'horoscope',
  });
};

export const readGuidanceFromDevice = async (sign: string, date: string): Promise<string | null> => {
  try {
    const key = buildCacheKey(sign, date);
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GuidanceCacheEntry;
    if (parsed.date !== date || typeof parsed.content !== 'string') {
      return null;
    }
    return parsed.content;
  } catch (error) {
    console.warn('Failed to read guidance cache:', error);
    return null;
  }
};

export const readLatestGuidanceFromDevice = async (sign: string): Promise<GuidanceCacheEntry | null> => {
  try {
    const prefix = buildCachePrefix(sign);
    const allKeys = await AsyncStorage.getAllKeys();
    const matchingKeys = allKeys.filter((key) => key.startsWith(prefix));
    if (matchingKeys.length === 0) {
      return null;
    }

    const keyValuePairs = await AsyncStorage.multiGet(matchingKeys);
    let latest: GuidanceCacheEntry | null = null;
    for (const [, value] of keyValuePairs) {
      if (!value) continue;
      try {
        const parsed = JSON.parse(value) as GuidanceCacheEntry;
        if (!parsed?.content || !parsed?.date) continue;
        if (!latest || parsed.date > latest.date) {
          latest = parsed;
        }
      } catch (parseError) {
        console.warn('Failed to parse cached guidance entry:', parseError);
      }
    }
    return latest;
  } catch (error) {
    console.warn('Failed to read latest guidance cache:', error);
    return null;
  }
};

type GuidanceFallbackOptions = {
  date?: string;
  types?: DailyCacheType[];
  fallbackToLastAvailable?: boolean;
};

export const getDailyGuidanceWithFallback = async (
  sign: string | null | undefined,
  options?: GuidanceFallbackOptions,
): Promise<DailyGuidanceResult | null> => {
  if (!sign) {
    return null;
  }

  const targetDate = options?.date ?? getTodayIsoDate();
  const preferredTypes = options?.types?.length ? options.types : (['horoscope'] as DailyCacheType[]);

  for (const type of preferredTypes) {
    const record = await fetchDailyCacheRecord({ sign, type, date: targetDate });
    if (record) {
      return { ...record, source: 'current-remote' };
    }
  }

  if (!options?.fallbackToLastAvailable) {
    return null;
  }

  const deviceFallback = await readLatestGuidanceFromDevice(sign);
  if (deviceFallback?.content) {
    const fallbackType = preferredTypes[0] ?? 'horoscope';
    return {
      content: deviceFallback.content,
      date: deviceFallback.date,
      type: fallbackType,
      source: 'fallback-device',
    };
  }

  for (const type of preferredTypes) {
    const fallbackRecord = await fetchMostRecentDailyCacheRecord({
      sign,
      type,
      beforeOrEqualDate: targetDate,
    });
    if (fallbackRecord) {
      return { ...fallbackRecord, source: 'fallback-remote' };
    }
  }

  return null;
};

export const writeGuidanceToDevice = async (sign: string, date: string, content: string): Promise<void> => {
  try {
    const key = buildCacheKey(sign, date);
    const entry: GuidanceCacheEntry = {
      content,
      date,
      cachedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(key, JSON.stringify(entry));
  } catch (error) {
    console.warn('Failed to persist guidance cache:', error);
  }
};

