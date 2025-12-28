import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Dimensions, Image, PanResponder, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { fetchPublicProfile, PublicProfile } from '../lib/profiles/api';
import { getSignedUrl } from '../lib/storage/signedUrl';
import { calculateAge, formatName } from '../lib/utils/age';
import { addToHotlist, isInHotlist } from '../lib/hotlist/api';
import { useSupabaseAuth } from '../lib/auth/useSupabaseAuth';
import { checkAndCreateMatch } from '../lib/matches/api';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const AUTO_ADVANCE_DURATION = 5000; // 5 seconds per image
const SWIPE_THRESHOLD = 50; // Minimum swipe distance to trigger navigation

type ProfilePreviewScreenProps = {
  profileId: string;
  myHotlist: string[];
  compatibility?: number;
  onBack: () => void;
  onNavigateToDetail: () => void;
  onNavigateToConversation?: (targetUserId: string, compatibility?: number) => void;
};

export const ProfilePreviewScreen: React.FC<ProfilePreviewScreenProps> = ({
  profileId,
  myHotlist,
  compatibility,
  onBack,
  onNavigateToDetail,
  onNavigateToConversation,
}) => {
  const { session } = useSupabaseAuth();
  const userId = session?.user.id;
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Array<{ path: string; url: string | null }>>([]);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [isInMyHotlist, setIsInMyHotlist] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isSwiping, setIsSwiping] = useState(false);
  
  const autoAdvanceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const progressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const imageDisplayStartTimeRef = useRef<number>(Date.now());
  const swipeXRef = useRef<number>(0);

  // Load profile and photos
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await fetchPublicProfile(profileId);
        if (!mounted || !data) return;
        setProfile(data);
        setIsInMyHotlist(isInHotlist(myHotlist, profileId));

        // Load all photos
        const photoPaths = (data.photos ?? []) as string[];
        let allPhotos = [...photoPaths];
        if (data.profile_photo && !photoPaths.includes(data.profile_photo)) {
          allPhotos = [data.profile_photo, ...photoPaths];
        }
        if (allPhotos.length === 0 && data.profile_photo) {
          allPhotos = [data.profile_photo];
        }

        // Load signed URLs for all photos
        const photosWithUrls: Array<{ path: string; url: string | null }> = [];
        for (const path of allPhotos) {
          try {
            const url = await getSignedUrl('profile-photos', path);
            if (url) {
              photosWithUrls.push({ path, url });
            }
          } catch (e) {
            console.error('Failed to get signed URL for', path, e);
          }
        }

        if (mounted) {
          setPhotoUrls(photosWithUrls);
          if (data.profile_photo && photosWithUrls.length > 0) {
            const profilePhotoIndex = photosWithUrls.findIndex((p) => p.path === data.profile_photo);
            if (profilePhotoIndex >= 0) {
              setCurrentPhotoIndex(profilePhotoIndex);
            }
          }
        }
      } catch (e: any) {
        Alert.alert('Failed to load profile', String(e?.message ?? e));
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [profileId, myHotlist]);

  // Auto-advance logic
  useEffect(() => {
    // Clear timers if paused or swiping
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }

    if (loading || photoUrls.length <= 1 || isPaused || isSwiping) {
      return;
    }

    // Reset progress when photo changes
    setProgress(0);
    imageDisplayStartTimeRef.current = Date.now();

    // Update progress bar every 50ms
    progressTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - imageDisplayStartTimeRef.current;
      const newProgress = Math.min((elapsed / AUTO_ADVANCE_DURATION) * 100, 100);
      setProgress(newProgress);
    }, 50);

    // Auto-advance to next image
    autoAdvanceTimerRef.current = setTimeout(() => {
      setCurrentPhotoIndex((prev) => {
        if (prev < photoUrls.length - 1) {
          return prev + 1;
        }
        // Loop back to first image if at the end
        return 0;
      });
    }, AUTO_ADVANCE_DURATION);

    return () => {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current);
        progressTimerRef.current = null;
      }
    };
  }, [loading, photoUrls.length, currentPhotoIndex, isPaused, isSwiping]);

  // Pan responder for swipe gestures
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 10 || Math.abs(gestureState.dy) > 10;
      },
      onPanResponderGrant: () => {
        setIsPaused(true);
        setIsSwiping(true);
        swipeXRef.current = 0;
      },
      onPanResponderMove: (_, gestureState) => {
        swipeXRef.current = gestureState.dx;
      },
      onPanResponderRelease: (_, gestureState) => {
        const swipeDistance = Math.abs(gestureState.dx);
        const swipeVelocity = Math.abs(gestureState.vx);

        if (swipeDistance > SWIPE_THRESHOLD || swipeVelocity > 0.5) {
          if (gestureState.dx > 0) {
            // Swipe right - previous image
            setCurrentPhotoIndex((prev) => (prev > 0 ? prev - 1 : photoUrls.length - 1));
          } else {
            // Swipe left - next image
            setCurrentPhotoIndex((prev) => (prev < photoUrls.length - 1 ? prev + 1 : 0));
          }
        }

        setIsSwiping(false);
        // Small delay before resuming auto-advance
        setTimeout(() => {
          setIsPaused(false);
        }, 300);
      },
    })
  ).current;

  // Handle Android back button
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => backHandler.remove();
  }, [onBack]);

  const handleHeartPress = useCallback(async () => {
    if (!userId || !profileId) return;

    if (isInMyHotlist) {
      Alert.alert('Already in hotlist', 'This profile is already in your hotlist.');
      return;
    }

    setIsInMyHotlist(true);
    try {
      await addToHotlist(userId, profileId);
      const match = await checkAndCreateMatch(userId, profileId);
      if (match) {
        const name = profile?.first_name || 'this person';
        Alert.alert("🎉 It's a Match!", `You and ${name} liked each other!`);
      } else {
        Alert.alert('Added', 'Added to hotlist!');
      }
    } catch (e: any) {
      Alert.alert('Failed', String(e?.message ?? e));
      setIsInMyHotlist(false);
    }
  }, [userId, profileId, isInMyHotlist, profile]);

  const handleMessagePress = useCallback(() => {
    if (onNavigateToConversation && profileId && compatibility !== undefined && compatibility >= 75) {
      onNavigateToConversation(profileId, compatibility);
    }
  }, [onNavigateToConversation, profileId, compatibility]);

  const handlePassPress = useCallback(() => {
    onBack();
  }, [onBack]);

  if (loading || photoUrls.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#fff" />
        </View>
      </SafeAreaView>
    );
  }

  const currentPhoto = photoUrls[currentPhotoIndex];
  const displayName = profile ? formatName(profile.first_name, profile.last_name) : '';
  const age = profile?.birth_date ? calculateAge(profile.birth_date) : null;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Progress bars at top */}
      {photoUrls.length > 1 && (
        <View style={styles.progressContainer}>
          {photoUrls.map((_, index) => (
            <View key={index} style={styles.progressBarWrapper}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width:
                      index < currentPhotoIndex
                        ? '100%'
                        : index === currentPhotoIndex
                        ? `${progress}%`
                        : '0%',
                    backgroundColor: index === currentPhotoIndex ? '#fff' : 'rgba(255,255,255,0.5)',
                  },
                ]}
              />
            </View>
          ))}
        </View>
      )}

      {/* Header with back button and info button */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.iconButton}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }} />
        
      </View>

      {/* Main image with swipe gesture */}
      <View style={styles.imageContainer} {...panResponder.panHandlers}>
        <Image source={{ uri: currentPhoto.url! }} style={styles.image} resizeMode="cover" />
        
        {/* Profile info overlay */}
        <View style={styles.infoOverlay}>
          <View style={styles.nameRow}>
            <View style={styles.nameContainer}>
              <Text style={styles.name}>
                {displayName}
                {age !== null && `, ${age}`}
              </Text>
            </View>
            <TouchableOpacity onPress={onNavigateToDetail} style={styles.infoButton}>
              <MaterialCommunityIcons name="information" size={22} color="#111827" />
              <Text style={styles.infoButtonText}>View Info</Text>
            </TouchableOpacity>
          </View>
          
          {/* Zodiac Signs */}
          {(profile?.western_sign || profile?.chinese_sign) && (
            <View style={styles.signsRow}>
              {profile?.western_sign && (() => {
                const spec = getWesternZodiacIcon(profile.western_sign);
                return (
                  <View style={styles.signGroup}>
                    {spec?.family === 'mci' && (
                      <MaterialCommunityIcons name={spec.name as any} size={18} color="#EBB85C" style={styles.signIcon} />
                    )}
                    {spec?.family === 'fa5' && (
                      <FontAwesome5 name={spec.name as any} size={16} color="#EBB85C" style={styles.signIcon} />
                    )}
                    <Text style={styles.signText}>{profile.western_sign}</Text>
                  </View>
                );
              })()}
              {profile?.western_sign && profile?.chinese_sign && (
                <Text style={styles.signSeparator}>•</Text>
              )}
              {profile?.chinese_sign && (
                <View style={styles.signGroup}>
                  {(() => {
                    const emoji = getChineseZodiacEmoji(profile.chinese_sign);
                    return emoji ? <Text style={styles.signEmoji}>{emoji}</Text> : null;
                  })()}
                  <Text style={styles.signText}>{profile.chinese_sign}</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </View>

      {/* Action buttons at bottom */}
      <View style={styles.actionButtons}>
        <TouchableOpacity style={[styles.actionButton, styles.undoButton]} onPress={() => {}}>
          <MaterialCommunityIcons name="arrow-u-left-top" size={28} color="#fff" />
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.actionButton, styles.passButton]} onPress={handlePassPress}>
          <MaterialCommunityIcons name="close" size={32} color="#fff" />
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.actionButton, styles.superLikeButton]} onPress={() => {}}>
          <MaterialCommunityIcons name="star" size={28} color="#fff" />
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.actionButton, styles.likeButton]} onPress={handleHeartPress}>
          <MaterialCommunityIcons name="heart" size={28} color="#fff" />
        </TouchableOpacity>
        
        <TouchableOpacity style={[styles.actionButton, styles.boostButton]} onPress={() => {}}>
          <MaterialCommunityIcons name="lightning-bolt" size={28} color="#fff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressContainer: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingTop: 8,
    gap: 4,
  },
  progressBarWrapper: {
    flex: 1,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 1.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBB85C',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  infoButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    flex: 1,
    width: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  infoOverlay: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'transparent',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  nameContainer: {
    flex: 1,
    marginRight: 12,
  },
  name: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  verifiedBadge: {
    marginLeft: 8,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 12,
    padding: 2,
  },
  signsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 8,
  },
  signGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal:15,
    paddingVertical: 7,
    borderRadius: 50,
    gap: 4,
  },
  signIcon: {
    marginRight: 2,
  },
  signEmoji: {
    fontSize: 16,
    marginRight: 4,
  },
  signText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    
  },
  signSeparator: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
    marginHorizontal: 4,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  tag: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  tagText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: 'transparent',
  },
  actionButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  undoButton: {
    backgroundColor: '#fb923c', // Orange
  },
  passButton: {
    backgroundColor: '#ef4444', // Red
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  superLikeButton: {
    backgroundColor: '#3b82f6', // Blue
  },
  likeButton: {
    backgroundColor: '#10b981', // Green
  },
  boostButton: {
    backgroundColor: '#a855f7', // Purple
  },
});

export default ProfilePreviewScreen;

