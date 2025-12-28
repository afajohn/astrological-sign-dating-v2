import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  InteractionManager,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { supabase } from '../lib/supabase';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { cacheProfileUrl, getCachedProfileUrl } from '../lib/cache/profileCache';
import { readExploreDeckCache, writeExploreDeckCache } from '../lib/cache/exploreCache';
import { getCompositeCompatibility } from '../lib/compatibility';
import { calculateAge, formatName } from '../lib/utils/age';
import { addToHotlist, isInHotlist } from '../lib/hotlist/api';
import { checkAndCreateMatch } from '../lib/matches/api';
import { SwipeableCard } from '../components/SwipeableCard';
import { GridCard } from '../components/GridCard';
import ProfileDetailScreen from './ProfileDetailScreen';
import ProfilePreviewScreen from './ProfilePreviewScreen';
import type { ExploreCard, ExploreFilters, ExploreCountryFilter, ExploreSeekingFilter, ExploreAgeRange } from '../lib/explore/types';

type ExploreItem = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  birth_date: string | null;
  gender: string | null;
  seeking: string | null;
  country: string | null;
  profile_photo: string | null;
  western_sign: string | null;
  chinese_sign: string | null;
  bio: string | null;
};

type ExploreScreenProps = {
  onNavigateToConversation?: (targetUserId: string, compatibility?: number) => void;
  requireAuth?: boolean; // If true, show auth prompt on swipe
  onNavigateToRegistration?: () => void; // Handler to navigate to registration
};

export const ExploreScreen: React.FC<ExploreScreenProps> = ({ 
  onNavigateToConversation, 
  requireAuth = false,
  onNavigateToRegistration
}) => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [cardStack, setCardStackState] = useState<ExploreCard[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [mySign, setMySign] = useState<string | null>(null);
  const [myChineseSign, setMyChineseSign] = useState<string | null>(null);
  const [myHotlist, setMyHotlist] = useState<string[]>([]);
  const [country, setCountry] = useState<ExploreCountryFilter>('All');
  const [page, setPageState] = useState(0);
  const [seekingFilter, setSeekingFilter] = useState<ExploreSeekingFilter>('All');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [countryDDOpen, setCountryDDOpen] = useState(false);
  const [seekingDDOpen, setSeekingDDOpen] = useState(false);
  const [ageDDOpen, setAgeDDOpen] = useState(false);
  const [ageRange, setAgeRange] = useState<ExploreAgeRange>('All');
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [selectedPreviewProfileId, setSelectedPreviewProfileId] = useState<string | null>(null);
  const [selectedCompatibility, setSelectedCompatibility] = useState<number>(0);
  const [selectedWesternCompatibility, setSelectedWesternCompatibility] = useState<number>(0);
  const [selectedChineseCompatibility, setSelectedChineseCompatibility] = useState<number>(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'grid'>('cards'); // View mode: cards (swipeable) or grid
  const PAGE_SIZE = 30;
  const FILTERS_KEY = 'explore:filters:v1';
  const topCardVisibleAtRef = useRef<number | null>(null);
  const lastCardRemovedAtRef = useRef<number | null>(null);
  const lastTopCardIdRef = useRef<string | null>(null);
  const queryClient = useQueryClient();
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardStackRef = useRef<ExploreCard[]>([]);
  const pageRef = useRef<number>(0);

  const setCardStackSafe = useCallback(
    (valueOrUpdater: ExploreCard[] | ((prev: ExploreCard[]) => ExploreCard[])) => {
      setCardStackState((prev) => {
        const next =
          typeof valueOrUpdater === 'function'
            ? (valueOrUpdater as (previous: ExploreCard[]) => ExploreCard[])(prev)
            : valueOrUpdater;
        cardStackRef.current = next;
        return next;
      });
    },
    [],
  );

  const setPageSafe = useCallback(
    (next: number) => {
      pageRef.current = next;
      setPageState(next);
    },
    [],
  );

  useEffect(() => {
    cardStackRef.current = cardStack;
  }, [cardStack]);

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const filters = useMemo<ExploreFilters>(
    () => ({
      country,
      seeking: seekingFilter,
      ageRange,
    }),
    [country, seekingFilter, ageRange],
  );

  const persistDeck = useCallback(
    async (cards: ExploreCard[], pageValue: number, hasMoreValue: boolean) => {
      if (!userId) return;
      await writeExploreDeckCache(userId, filters, {
        cards,
        page: pageValue,
        hasMore: hasMoreValue,
      });
    },
    [userId, filters],
  );

  const schedulePersist = useCallback(
    (cards: ExploreCard[], nextPage: number, nextHasMore: boolean) => {
      InteractionManager.runAfterInteractions(() => {
        persistDeck(cards, nextPage, nextHasMore).catch(() => {});
      });
    },
    [persistDeck],
  );

  const getCountryFlag = (c: ExploreCountryFilter) => {
    if (c === 'Philippines') return '🇵🇭';
    if (c === 'Thailand') return '🇹🇭';
    return '🌐';
  };

const isAgeInRange = (age: number | null, range: ExploreAgeRange): boolean => {
  if (range === 'All' || age == null) return true;
  if (range === '18-25') return age >= 18 && age <= 25;
  if (range === '26-35') return age >= 26 && age <= 35;
  if (range === '36-45') return age >= 36 && age <= 45;
  return age >= 46;
};

type MyProfileData = {
  westernSign: string | null;
  chineseSign: string | null;
  hotlist: string[];
};

type ProfileRow = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  birth_date: string | null;
  gender: string | null;
  seeking: string | null;
  country: string | null;
  profile_photo: string | null;
  western_sign: string | null;
  chinese_sign: string | null;
  bio: string | null;
};

const fetchMyProfileData = async (userId: string): Promise<MyProfileData> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('western_sign, chinese_sign, hotlist')
    .eq('id', userId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return {
    westernSign: (data?.western_sign ?? null) as string | null,
    chineseSign: (data?.chinese_sign ?? null) as string | null,
    hotlist: ((data?.hotlist ?? []) as string[]) ?? [],
  };
};

type FetchExplorePageArgs = {
  userId: string;
  filters: ExploreFilters;
  page: number;
  pageSize: number;
  mySign: string | null;
  myChineseSign: string | null;
  myHotlist: string[];
};

type ExplorePageResult = {
  cards: ExploreCard[];
  hasMore: boolean;
  nextPage: number;
};

const fetchExploreProfilesPage = async ({
  userId,
  filters,
  page,
  pageSize,
  mySign,
  myChineseSign,
  myHotlist,
}: FetchExplorePageArgs): Promise<ExplorePageResult> => {
  let query = supabase
    .from('profiles')
    .select('id, first_name, last_name, birth_date, gender, seeking, country, profile_photo, western_sign, chinese_sign, bio')
    .neq('id', userId);

  if (filters.country !== 'All') {
    query = query.eq('country', filters.country);
  }

  if (filters.seeking !== 'All') {
    const genderValue = filters.seeking === 'Men' ? 'male' : 'female';
    query = query.eq('gender', genderValue);
  }

  const start = page * pageSize;
  const end = start + pageSize - 1;
  const { data, error } = await query.range(start, end);

  if (error) {
    throw new Error(error.message);
  }

  let list = (data ?? []) as ProfileRow[];
  if (filters.ageRange !== 'All') {
    list = list.filter((it) => isAgeInRange(calculateAge(it.birth_date), filters.ageRange));
  }

  const cards: ExploreCard[] = [];
  const photoPromises: Promise<void>[] = [];

  for (const item of list) {
    const compatibilityScores = getCompositeCompatibility({
      westernA: mySign,
      westernB: item.western_sign,
      chineseA: myChineseSign,
      chineseB: item.chinese_sign,
    });

    const card: ExploreCard = {
      id: item.id,
      photoUrl: null,
      firstName: item.first_name,
      lastName: item.last_name,
      age: calculateAge(item.birth_date),
      country: item.country,
      westernSign: item.western_sign,
      chineseSign: item.chinese_sign,
      compatibility: compatibilityScores.combined,
      westernCompatibility: compatibilityScores.western,
      chineseCompatibility: compatibilityScores.chinese,
      isInHotlist: isInHotlist(myHotlist, item.id),
      bio: item.bio,
    };

    if (item.profile_photo) {
      const photoPath = item.profile_photo;
      const photoPromise = (async () => {
        try {
          let url = await getCachedProfileUrl(photoPath);
          if (!url) {
            url = await getSignedUrl('profile-photos', photoPath);
            if (url) {
              await cacheProfileUrl(photoPath, url);
            }
          }
          card.photoUrl = url;
        } catch (e) {
          console.error('Failed to load photo for card:', e);
        }
      })();
      photoPromises.push(photoPromise);
    }

    cards.push(card);
  }

  await Promise.all(photoPromises);
  const hasMore = list.length === pageSize;

  return {
    cards,
    hasMore,
    nextPage: hasMore ? page + 1 : page + 1,
  };
};

  const getCountryAbbrev = (c: ExploreCountryFilter) => {
    if (c === 'Philippines') return 'Philippines';
    if (c === 'Thailand') return 'Thailand';
    return 'All';
  };

  // Load persisted filters
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(FILTERS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.country) setCountry(parsed.country);
          if (parsed.seekingFilter) setSeekingFilter(parsed.seekingFilter);
          if (parsed.ageRange) setAgeRange(parsed.ageRange);
        }
      } catch {}
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist filters on change (debounced)
  useEffect(() => {
    const toSave = { country, seekingFilter, ageRange };
    AsyncStorage.setItem(FILTERS_KEY, JSON.stringify(toSave)).catch(() => {});
  }, [country, seekingFilter, ageRange]);

  const load = useCallback(
    async (options?: { background?: boolean; preserveExisting?: boolean }) => {
      // Allow loading without userId for preview (non-authenticated users can browse)
      const background = options?.background ?? false;
      const preserveExisting = options?.preserveExisting ?? false;
      if (!background) setLoading(true);
      try {
        // Only fetch user profile if userId is available
        let sign: string | null = null;
        let chinese: string | null = null;
        let hotlist: string[] = [];
        
        if (userId) {
          const me = await supabase
            .from('profiles')
            .select('gender, seeking, western_sign, chinese_sign, country, hotlist')
            .eq('id', userId)
            .single();

          if (me.error) {
            console.error('Failed to load my profile:', me.error);
            // Continue loading even if user profile fails (might be unauthenticated)
          }

          sign = (me.data?.western_sign ?? null) as string | null;
          chinese = (me.data?.chinese_sign ?? null) as string | null;
          hotlist = (me.data?.hotlist ?? []) as string[];
        }
        
        setMySign(sign);
        setMyChineseSign(chinese);
        setMyHotlist(hotlist);

        let query = supabase
          .from('profiles')
          .select('id, first_name, last_name, birth_date, gender, seeking, country, profile_photo, western_sign, chinese_sign, bio');
        
        // Only exclude current user if userId is provided
        if (userId) {
          query = query.neq('id', userId);
        }

        if (country !== 'All') {
          query = query.eq('country', country);
        }

        if (seekingFilter !== 'All') {
          const genderValue = seekingFilter === 'Men' ? 'male' : 'female';
          query = query.eq('gender', genderValue);
        }

        const { data, error } = await query.range(0, PAGE_SIZE - 1);
        if (error) {
          console.error('Failed to load profiles:', error);
          if (!background) setLoading(false);
          return;
        }

        let list = (data ?? []) as ExploreItem[];
        if (ageRange !== 'All') {
          list = list.filter((it) => isAgeInRange(calculateAge(it.birth_date), ageRange));
        }
        const cards: ExploreCard[] = [];
        const photoPromises: Promise<void>[] = [];

        for (const item of list) {
        const compatibilityScores = getCompositeCompatibility({
          westernA: sign,
          westernB: item.western_sign,
          chineseA: chinese,
          chineseB: item.chinese_sign,
        });
          const card: ExploreCard = {
            id: item.id,
            photoUrl: null,
            firstName: item.first_name,
            lastName: item.last_name,
            age: calculateAge(item.birth_date),
            country: item.country,
            westernSign: item.western_sign,
            chineseSign: item.chinese_sign,
          compatibility: compatibilityScores.combined,
          westernCompatibility: compatibilityScores.western,
          chineseCompatibility: compatibilityScores.chinese,
            isInHotlist: isInHotlist(hotlist, item.id),
            bio: item.bio,
          };

          if (item.profile_photo) {
            const photoPath = item.profile_photo;
            const photoPromise = (async () => {
              try {
                let url = await getCachedProfileUrl(photoPath);
                if (!url) {
                  url = await getSignedUrl('profile-photos', photoPath);
                  if (url) {
                    await cacheProfileUrl(photoPath, url);
                  }
                }
                card.photoUrl = url;
              } catch (e) {
                console.error('Failed to load photo for card:', e);
              }
            })();
            photoPromises.push(photoPromise);
          }

          cards.push(card);
        }

        await Promise.all(photoPromises);
        const cardsWithPhotos = cards.map((card) => ({ ...card }));
        const nextHasMore = list.length === PAGE_SIZE;

        if (preserveExisting && cardStackRef.current.length > 0) {
          const refreshedMap = new Map(cardsWithPhotos.map((card) => [card.id, card]));
          const mergedCards = cardStackRef.current.map((existingCard) => {
            const refreshed = refreshedMap.get(existingCard.id);
            return refreshed ? { ...existingCard, ...refreshed } : existingCard;
          });
          const mergedHasMore = hasMore || nextHasMore;
          setCardStackSafe(mergedCards);
          setHasMore(mergedHasMore);
          const effectivePage = pageRef.current > 0 ? pageRef.current : 1;
          schedulePersist(mergedCards, effectivePage, mergedHasMore);
        } else {
          const placeholderCards = cards.map((card) => ({ ...card }));
          setCardStackSafe(placeholderCards);

          const cardsFinal = cardsWithPhotos;
          setCardStackSafe(cardsFinal);

          setPageSafe(1);
          setHasMore(nextHasMore);
          schedulePersist(cardsFinal, 1, nextHasMore);
        }
      } catch (e: any) {
        console.error('Explore load error:', e);
      } finally {
        if (!background) setLoading(false);
      }
    },
    [userId, country, seekingFilter, ageRange, PAGE_SIZE, hasMore, schedulePersist, setCardStackSafe, setPageSafe],
  );

  useEffect(() => {
    // Allow loading for non-authenticated users (they can browse profiles)
    // if (!userId) return; // REMOVED - allow loading without userId

    let cancelled = false;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      (async () => {
        try {
          // Only try to load cache if userId exists (for authenticated users)
          if (userId) {
            const cached = await readExploreDeckCache(userId, filters);
            if (cancelled) return;
            if (cached) {
              const normalizedCards = cached.cards.map((card) => ({
                ...card,
                westernCompatibility:
                  card.westernCompatibility ?? card.compatibility ?? 50,
                chineseCompatibility:
                  card.chineseCompatibility ?? card.compatibility ?? 50,
              }));
              setCardStackSafe(normalizedCards);
              setPageSafe(cached.page);
              setHasMore(cached.hasMore);
              setLoading(false);
              load({ background: true, preserveExisting: true });
              return;
            }
          }
          // No cache or no userId - load fresh
          setCardStackSafe([]);
          load({ background: false });
        } catch (error) {
          console.warn('Failed to initialize explore cache:', error);
          if (!cancelled) {
            load({ background: false });
          }
        }
      })();
    }, 250);

    return () => {
      cancelled = true;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [userId, filters, load, requireAuth]);

  const loadMore = useCallback(async () => {
    if ((!userId && requireAuth) || !hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      // Query next page
      let query = supabase
        .from('profiles')
        .select('id, first_name, last_name, birth_date, gender, seeking, country, profile_photo, western_sign, chinese_sign, bio');
      
      // Only exclude current user if userId is provided
      if (userId) {
        query = query.neq('id', userId);
      }
      
      // Only filter by country if not "All"
      if (country !== 'All') {
        query = query.eq('country', country);
      }

      // Apply seeking dropdown filter
      if (seekingFilter !== 'All') {
        const genderValue = seekingFilter === 'Men' ? 'male' : 'female';
        query = query.eq('gender', genderValue);
      }

      const start = page * PAGE_SIZE;
      const end = start + PAGE_SIZE - 1;
      const { data, error } = await query.range(start, end);

      if (error) {
        console.error('Failed to load more profiles:', error);
        return;
      }

      let list = (data ?? []) as ExploreItem[];
      if (ageRange !== 'All') {
        list = list.filter((it) => isAgeInRange(calculateAge(it.birth_date), ageRange));
      }
      if (list.length === 0) {
        setHasMore(false);
        return;
      }

      // Build card data with signed URLs and compatibility (with caching)
      const cards: ExploreCard[] = [];
      const photoPromises: Promise<void>[] = [];
      
      for (const item of list) {
        const compatibilityScores = getCompositeCompatibility({
          westernA: mySign,
          westernB: item.western_sign,
          chineseA: myChineseSign,
          chineseB: item.chinese_sign,
        });
        const card: ExploreCard = {
          id: item.id,
          photoUrl: null,
          firstName: item.first_name,
          lastName: item.last_name,
          age: calculateAge(item.birth_date),
          country: item.country,
          westernSign: item.western_sign,
          chineseSign: item.chinese_sign,
          compatibility: compatibilityScores.combined,
          westernCompatibility: compatibilityScores.western,
          chineseCompatibility: compatibilityScores.chinese,
          isInHotlist: isInHotlist(myHotlist, item.id),
          bio: item.bio,
        };
        
        // Load photo URL with caching (non-blocking)
        if (item.profile_photo) {
          const photoPath = item.profile_photo; // Store locally to avoid null check issues
          const photoPromise = (async () => {
            try {
              // Check cache first
              let url = await getCachedProfileUrl(photoPath);
              if (!url) {
                // Cache miss - fetch and cache
                url = await getSignedUrl('profile-photos', photoPath);
                if (url) {
                  await cacheProfileUrl(photoPath, url);
                }
              }
              card.photoUrl = url;
            } catch (e) {
              console.error('Failed to load photo for card:', e);
            }
          })();
          photoPromises.push(photoPromise);
        }
        
        cards.push(card);
      }

      const placeholderCards = cards.map((card) => ({ ...card }));
      setCardStackSafe((prev) => [...prev, ...placeholderCards]);

      await Promise.all(photoPromises);
      const cardsWithPhotos = cards.map((card) => ({ ...card }));
      const nextPage = page + 1;
      const nextHasMore = list.length === PAGE_SIZE;
      setCardStackSafe((prev) => {
        const updated = [...prev];
        const startIdx = updated.length - cardsWithPhotos.length;
        cardsWithPhotos.forEach((card, idx) => {
          updated[startIdx + idx] = card;
        });
        schedulePersist(updated, nextPage, nextHasMore);
        return updated;
      });
      
      setPageSafe(nextPage);
      setHasMore(nextHasMore);
    } catch (e: any) {
      console.error('Load more error:', e);
    } finally {
      setLoadingMore(false);
    }
  }, [userId, country, seekingFilter, ageRange, page, hasMore, loadingMore, mySign, myChineseSign, myHotlist, PAGE_SIZE, schedulePersist, setCardStackSafe, setPageSafe]);

  const getNextStackAfterRemoval = useCallback(
    (previous: ExploreCard[]): ExploreCard[] => {
      if (previous.length === 0) {
        return previous;
      }

      const now = Date.now();
      const removedCard = previous[0];
      const nextTopCard = previous.length > 1 ? previous[1] : null;

      if (removedCard && topCardVisibleAtRef.current) {
        const secondsVisible = (now - topCardVisibleAtRef.current) / 1000;
        console.log(
          `[ExploreTiming] card ${removedCard.id} removed after ${secondsVisible.toFixed(2)}s`,
        );
      }

      lastCardRemovedAtRef.current = now;

      if (nextTopCard) {
        topCardVisibleAtRef.current = now;
        lastTopCardIdRef.current = nextTopCard.id;
        console.log(`[ExploreTiming] card ${nextTopCard.id} active immediately`);
      } else {
        topCardVisibleAtRef.current = null;
        lastTopCardIdRef.current = null;
      }

      const nextStack = previous.slice(1);
      if (nextStack.length <= 3 && hasMore && !loadingMore) {
        InteractionManager.runAfterInteractions(() => {
          loadMore();
        });
      }
      schedulePersist(nextStack, page, hasMore);
      return nextStack;
    },
    [hasMore, loadingMore, loadMore, page, schedulePersist],
  );

  const handleSwipeLeft = useCallback(() => {
    // Check if authentication is required
    if (requireAuth && !userId) {
      Alert.alert(
        'Create Account Required',
        'Please create an account to enjoy the full AstroDating experience. Swipe through profiles, like people you\'re interested in, and start meaningful connections!',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Create Account',
            onPress: () => {
              if (onNavigateToRegistration) {
                onNavigateToRegistration();
              }
            },
            style: 'default',
          },
        ]
      );
      return;
    }
    
    // Pass - remove top card immediately (optimistic update for instant response)
    setCardStackSafe((prev) => getNextStackAfterRemoval(prev));
  }, [requireAuth, userId, onNavigateToRegistration, getNextStackAfterRemoval, setCardStackSafe]);

  const handleSwipeRight = useCallback(() => {
    // Check if authentication is required
    if (requireAuth && !userId) {
      Alert.alert(
        'Create Account Required',
        'Please create an account to enjoy the full AstroDating experience. Swipe through profiles, like people you\'re interested in, and start meaningful connections!',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Create Account',
            onPress: () => {
              if (onNavigateToRegistration) {
                onNavigateToRegistration();
              }
            },
            style: 'default',
          },
        ]
      );
      return;
    }
    
    setCardStackSafe((prev) => getNextStackAfterRemoval(prev));
  }, [requireAuth, userId, onNavigateToRegistration, getNextStackAfterRemoval, setCardStackSafe]);

  const handleHeartPress = useCallback((cardId?: string) => {
    const card = cardId ? cardStack.find((c) => c.id === cardId) : cardStack[0];
    if (!card) return;
    
    // Check if authentication is required
    if (requireAuth && !userId) {
      Alert.alert(
        'Create Account Required',
        'Please create an account to like profiles and start meaningful connections!',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Create Account',
            onPress: () => {
              if (onNavigateToRegistration) {
                onNavigateToRegistration();
              }
            },
            style: 'default',
          },
        ]
      );
      return;
    }
    
    if (!userId) return;

    if (card.isInHotlist) {
      Alert.alert('Already in hotlist', 'This profile is already in your hotlist.');
      return;
    }

    setMyHotlist((prev) => [...prev, card.id]);
    setCardStackSafe((prev) => {
      const updated = prev.map((c) => (c.id === card.id ? { ...c, isInHotlist: true } : c));
      schedulePersist(updated, page, hasMore);
      return updated;
    });

    InteractionManager.runAfterInteractions(() => {
      (async () => {
        try {
          await addToHotlist(userId, card.id);
          const match = await checkAndCreateMatch(userId, card.id);
          if (match) {
            const name = card.firstName || 'this person';
            Alert.alert("🎉 It's a Match!", `You and ${name} liked each other!`);
          } else {
            Alert.alert('Added', 'Added to hotlist!');
          }
        } catch (e: any) {
          Alert.alert('Failed', String(e?.message ?? e));
        }
      })();
    });
  }, [cardStack, hasMore, page, schedulePersist, userId, requireAuth, onNavigateToRegistration]);

  const handleMessagePress = useCallback((cardId?: string) => {
    const card = cardId ? cardStack.find((c) => c.id === cardId) : cardStack[0];
    if (!card) return;
    
    // Check if authentication is required
    if (requireAuth && !userId) {
      Alert.alert(
        'Create Account Required',
        'Please create an account to message other members and start conversations!',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Create Account',
            onPress: () => {
              if (onNavigateToRegistration) {
                onNavigateToRegistration();
              }
            },
            style: 'default',
          },
        ]
      );
      return;
    }
    
    if (onNavigateToConversation) {
      // Pass compatibility score for intro message requirement
      onNavigateToConversation(card.id, card.compatibility);
    }
  }, [cardStack, onNavigateToConversation, requireAuth, userId, onNavigateToRegistration]);

  const handleCardPress = useCallback((cardId?: string) => {
    const card = cardId ? cardStack.find((c) => c.id === cardId) : cardStack[0];
    if (!card) return;

    // Check if authentication is required
    if (requireAuth && !userId) {
      Alert.alert(
        'Create Account Required',
        'Please create an account to view profile details and enjoy the full AstroDating experience!',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Create Account',
            onPress: () => {
              if (onNavigateToRegistration) {
                onNavigateToRegistration();
              }
            },
            style: 'default',
          },
        ]
      );
      return;
    }

    // Navigate to preview screen first
    setSelectedPreviewProfileId(card.id);
    setSelectedCompatibility(card.compatibility);
    setSelectedWesternCompatibility(card.westernCompatibility);
    setSelectedChineseCompatibility(card.chineseCompatibility);
  }, [cardStack, requireAuth, userId, onNavigateToRegistration]);

  useEffect(() => {
    const currentTopId = cardStack[0]?.id ?? null;
    if (currentTopId === lastTopCardIdRef.current) {
      return;
    }

    if (currentTopId) {
      topCardVisibleAtRef.current = Date.now();
    } else {
      topCardVisibleAtRef.current = null;
    }

    lastTopCardIdRef.current = currentTopId;
  }, [cardStack]);

  const handleBackFromPreview = useCallback(() => {
    setSelectedPreviewProfileId(null);
  }, []);

  const handleNavigateToDetailFromPreview = useCallback(() => {
    if (selectedPreviewProfileId) {
      // Keep selectedPreviewProfileId so we can navigate back to preview
      setSelectedProfileId(selectedPreviewProfileId);
      // Don't clear selectedPreviewProfileId - it will be used when going back
    }
  }, [selectedPreviewProfileId]);

  const handleBackFromDetail = useCallback(() => {
    // If we came from preview, go back to preview
    // Otherwise, go back to explore screen
    if (selectedPreviewProfileId) {
      setSelectedProfileId(null);
      // Keep selectedPreviewProfileId so preview screen shows
    } else {
      setSelectedProfileId(null);
    }
  }, [selectedPreviewProfileId]);

  // Handle Android back button when viewing profile preview
  useEffect(() => {
    if (!selectedPreviewProfileId) return;

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBackFromPreview();
      return true; // Prevent default behavior
    });

    return () => backHandler.remove();
  }, [selectedPreviewProfileId, handleBackFromPreview]);

  // Handle Android back button when viewing profile detail
  useEffect(() => {
    if (!selectedProfileId) return;

    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBackFromDetail();
      return true; // Prevent default behavior
    });

    return () => backHandler.remove();
  }, [selectedProfileId, handleBackFromDetail]);

  // Show full profile detail screen (when navigating from preview)
  if (selectedProfileId && selectedPreviewProfileId) {
    return (
      <ProfileDetailScreen
        profileId={selectedProfileId}
        mySign={mySign}
        myChineseSign={myChineseSign}
        myHotlist={myHotlist}
        compatibility={selectedCompatibility}
        westernCompatibility={selectedWesternCompatibility}
        chineseCompatibility={selectedChineseCompatibility}
        onBack={handleBackFromDetail}
        onNavigateToConversation={onNavigateToConversation}
      />
    );
  }

  // Show profile preview screen
  if (selectedPreviewProfileId) {
    return (
      <ProfilePreviewScreen
        profileId={selectedPreviewProfileId}
        myHotlist={myHotlist}
        compatibility={selectedCompatibility}
        onBack={handleBackFromPreview}
        onNavigateToDetail={handleNavigateToDetailFromPreview}
        onNavigateToConversation={onNavigateToConversation}
      />
    );
  }

  // Show full profile detail screen (when navigating directly from explore)
  if (selectedProfileId) {
    return (
      <ProfileDetailScreen
        profileId={selectedProfileId}
        mySign={mySign}
        myChineseSign={myChineseSign}
        myHotlist={myHotlist}
        compatibility={selectedCompatibility}
        westernCompatibility={selectedWesternCompatibility}
        chineseCompatibility={selectedChineseCompatibility}
        onBack={handleBackFromDetail}
        onNavigateToConversation={onNavigateToConversation}
      />
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f3f4f6' }} edges={['top']}>
      <View style={{ flex: 1, paddingBottom: 100 }}>
      <View style={{ flexDirection: 'row', padding: 12, alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff' }}>
        <Text accessibilityRole="header" style={{ fontSize: 18, fontWeight: '700' }}>Explore</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {/* View Mode Toggle */}
          <View style={{ flexDirection: 'row', borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#f3f4f6', overflow: 'hidden' }}>
            <TouchableOpacity
              accessibilityLabel="Card view"
              onPress={() => setViewMode('cards')}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 12,
                backgroundColor: viewMode === 'cards' ? 'rgba(53, 5, 82, 0.77)' : 'transparent',
              }}
            >
              <MaterialCommunityIcons
                name="cards-variant"
                size={18}
                color={viewMode === 'cards' ? '#fff' : '#374151'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityLabel="Grid view"
              onPress={() => setViewMode('grid')}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 12,
                backgroundColor: viewMode === 'grid' ? 'rgba(53, 5, 82, 0.77)' : 'transparent',
              }}
            >
              <MaterialCommunityIcons
                name="view-grid"
                size={18}
                color={viewMode === 'grid' ? '#fff' : '#374151'}
              />
            </TouchableOpacity>
          </View>
          {/* Filters Button */}
          <TouchableOpacity
            accessibilityLabel="Open filters"
            onPress={() => setFiltersOpen(true)}
            style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#f3f4f6' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialCommunityIcons name={"filter-cog" as any} size={18} color="#374151" />
              <Text style={{ fontSize: 14, color: '#374151', fontWeight: '600', marginLeft: 6 }}>Filters</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Unified Filters Modal with Dropdown Lists */}
      <Modal visible={filtersOpen} transparent animationType="fade" onRequestClose={() => setFiltersOpen(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '90%', backgroundColor: '#fff', borderRadius: 12, padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#111827' }}>Filters</Text>
              <TouchableOpacity accessibilityLabel="Close filters" onPress={() => setFiltersOpen(false)} style={{ padding: 8 }}>
                <Text style={{ fontSize: 18, color: '#374151' }}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Country Dropdown (within modal) */}
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 6 }}>Country</Text>
              <TouchableOpacity
                onPress={() => { setCountryDDOpen((o) => !o); setSeekingDDOpen(false); setAgeDDOpen(false); }}
                style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#f9fafb' }}
              >
                <Text style={{ fontSize: 14, color: '#111827', fontWeight: '600' }}>{`${getCountryFlag(country)} ${getCountryAbbrev(country)}`}</Text>
              </TouchableOpacity>
              {countryDDOpen && (
                <View style={{ marginTop: 8, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
                  {(['All','Philippines','Thailand'] as const).map((c) => (
                    <TouchableOpacity
                      key={c}
                      onPress={() => { setCountry(c); setCountryDDOpen(false); setPageSafe(0); }}
                      style={{ paddingVertical: 10, paddingHorizontal: 12, backgroundColor: country === c ? 'rgba(53, 5, 82, 0.1)' : '#fff' }}
                    >
                      <Text style={{ fontSize: 14, color: '#111827' }}>{`${getCountryFlag(c)} ${getCountryAbbrev(c)}`}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Seeking Dropdown (within modal) */}
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 6 }}>Seeking</Text>
              <TouchableOpacity
                onPress={() => { setSeekingDDOpen((o) => !o); setCountryDDOpen(false); setAgeDDOpen(false); }}
                style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#f9fafb' }}
              >
                <Text style={{ fontSize: 14, color: '#111827', fontWeight: '600' }}>{seekingFilter}</Text>
              </TouchableOpacity>
              {seekingDDOpen && (
                <View style={{ marginTop: 8, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
                  {(['All','Men','Women'] as const).map((s) => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => { setSeekingFilter(s); setSeekingDDOpen(false); setPageSafe(0); }}
                      style={{ paddingVertical: 10, paddingHorizontal: 12, backgroundColor: seekingFilter === s ? 'rgba(53, 5, 82, 0.1)' : '#fff' }}
                    >
                      <Text style={{ fontSize: 14, color: '#111827' }}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Age Dropdown (within modal) */}
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 6 }}>Age</Text>
              <TouchableOpacity
                onPress={() => { setAgeDDOpen((o) => !o); setCountryDDOpen(false); setSeekingDDOpen(false); }}
                style={{ paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', backgroundColor: '#f9fafb' }}
              >
                <Text style={{ fontSize: 14, color: '#111827', fontWeight: '600' }}>{ageRange}</Text>
              </TouchableOpacity>
              {ageDDOpen && (
                <View style={{ marginTop: 8, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
                  {(['All','18-25','26-35','36-45','46+'] as const).map((a) => (
                    <TouchableOpacity
                      key={a}
                      onPress={() => { setAgeRange(a); setAgeDDOpen(false); setPageSafe(0); }}
                      style={{ paddingVertical: 10, paddingHorizontal: 12, backgroundColor: ageRange === a ? 'rgba(53, 5, 82, 0.1)' : '#fff' }}
                    >
                      <Text style={{ fontSize: 14, color: '#111827' }}>{a}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
              <TouchableOpacity onPress={() => { setCountry('All'); setSeekingFilter('All'); setAgeRange('All'); setPageSafe(0); }} style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, backgroundColor: 'rgba(53, 5, 82, 0.05)' }}>
                <Text style={{ fontSize: 14, color: 'rgba(53, 5, 82, 0.77)', fontWeight: '700' }}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setFiltersOpen(false)} style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8, backgroundColor: 'rgba(53, 5, 82, 0.77)' }}>
                <Text style={{ fontSize: 14, color: '#fff', fontWeight: '700' }}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator />
        </View>
      ) : cardStack.length === 0 ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
          <Text style={{ color: 'rgba(53, 5, 82, 0.77)' }}>No profiles found</Text>
        </View>
      ) : viewMode === 'cards' ? (
        // Swipeable Cards View
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          {cardStack.slice(0, 5).map((card, index) => (
            <SwipeableCard
              key={card.id}
              item={card}
              onSwipeLeft={index === 0 ? handleSwipeLeft : undefined}
              onSwipeRight={index === 0 ? handleSwipeRight : undefined}
              onHeartPress={index === 0 ? () => handleHeartPress() : undefined}
              onMessagePress={index === 0 ? () => handleMessagePress() : undefined}
              onCardPress={index === 0 ? () => handleCardPress() : undefined}
              index={index}
              totalCards={Math.min(cardStack.length, 5)}
            />
          ))}
        </View>
      ) : (
        // Grid View (2 cards per row)
        <ScrollView
          contentContainerStyle={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            padding: 16,
            paddingBottom: 120,
            justifyContent: 'space-between',
          }}
          showsVerticalScrollIndicator={false}
          onScrollEndDrag={() => {
            // Load more when near bottom
            if (hasMore && !loadingMore) {
              loadMore();
            }
          }}
        >
          {cardStack.map((card) => (
            <GridCard
              key={card.id}
              item={card}
              onCardPress={() => handleCardPress(card.id)}
              onHeartPress={() => handleHeartPress(card.id)}
              onMessagePress={() => handleMessagePress(card.id)}
            />
          ))}
          {loadingMore && (
            <View style={{ width: '100%', padding: 16, alignItems: 'center' }}>
              <ActivityIndicator />
            </View>
          )}
        </ScrollView>
      )}
      </View>
    </SafeAreaView>
  );
};

export default ExploreScreen;
