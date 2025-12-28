import React, { useCallback } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';

type SwipeableCardProps = {
  item: {
    id: string;
    photoUrl: string | null;
    firstName: string | null;
    lastName: string | null;
    age: number | null;
    country: string | null;
    westernSign: string | null;
    chineseSign: string | null;
    compatibility: number;
    westernCompatibility: number;
    chineseCompatibility: number;
    isInHotlist: boolean;
    bio: string | null;
  };
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onHeartPress?: () => void;
  onMessagePress?: () => void;
  onCardPress?: () => void;
  index: number;
  totalCards: number;
};

const getCountryFlag = (country: string | null): string => {
  if (country === 'Philippines') return '🇵🇭';
  if (country === 'Thailand') return '🇹🇭';
  return '🏳️';
};

const STACK_OFFSET_Y = 14;
const STACK_SCALE_STEP = 0.05;
const BASE_SCALE = 0.86;
const TAP_THRESHOLD = 12;
const SWIPE_THRESHOLD = 140;
const SWIPE_OUT_DISTANCE = 480;

export const SwipeableCard: React.FC<SwipeableCardProps> = ({
  item,
  onSwipeLeft,
  onSwipeRight,
  onHeartPress,
  onMessagePress,
  onCardPress,
  index,
  totalCards,
}) => {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const hasMoved = useSharedValue(false);
  const actionButtonPressed = useSharedValue(false);

  const handleSwipeLeftJS = useCallback(() => {
    onSwipeLeft?.();
  }, [onSwipeLeft]);

  const handleSwipeRightJS = useCallback(() => {
    onSwipeRight?.();
  }, [onSwipeRight]);

  const handleCardPressJS = useCallback(() => {
    onCardPress?.();
  }, [onCardPress]);

  const tapGesture = Gesture.Tap()
    .enabled(index === 0)
    .maxDeltaX(32)
    .maxDeltaY(32)
    .onEnd((_event, success) => {
      if (!success || actionButtonPressed.value) {
        return;
      }
      runOnJS(handleCardPressJS)();
    });

  const panGesture = Gesture.Pan()
    .enabled(index === 0)
    .onBegin(() => {
      hasMoved.value = false;
    })
    .onChange((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
      if (
        !hasMoved.value &&
        (Math.abs(event.translationX) > TAP_THRESHOLD || Math.abs(event.translationY) > TAP_THRESHOLD)
      ) {
        hasMoved.value = true;
      }
    })
    .onEnd((event) => {
      const projectedX = event.translationX + event.velocityX * 0.15;

      if (projectedX > SWIPE_THRESHOLD) {
        translateX.value = withTiming(SWIPE_OUT_DISTANCE, { duration: 220 }, () => {
          runOnJS(handleSwipeRightJS)();
        });
        translateY.value = withTiming(event.translationY, { duration: 220 });
        return;
      }

      if (projectedX < -SWIPE_THRESHOLD) {
        translateX.value = withTiming(-SWIPE_OUT_DISTANCE, { duration: 220 }, () => {
          runOnJS(handleSwipeLeftJS)();
        });
        translateY.value = withTiming(event.translationY, { duration: 220 });
        return;
      }

      translateX.value = withSpring(0);
      translateY.value = withSpring(0);
      if (!hasMoved.value) {
        runOnJS(handleCardPressJS)();
      }
    })
    .onFinalize(() => {
      if (index !== 0) {
        translateX.value = 0;
        translateY.value = 0;
        hasMoved.value = false;
      }
    });

  const composedGesture = Gesture.Exclusive(tapGesture, panGesture);

  const stackedTranslateY = index * STACK_OFFSET_Y;
  const stackedScale = Math.max(BASE_SCALE, 1 - index * STACK_SCALE_STEP);
  const westernScore = item.westernCompatibility ?? item.compatibility;
  const chineseScore = item.chineseCompatibility ?? item.compatibility;

  const animatedCardStyle = useAnimatedStyle(() => {
    const transforms: any[] = [];

    if (index === 0) {
      const rotation = (translateX.value / SWIPE_THRESHOLD) * 15;
      transforms.push({ translateX: translateX.value });
      transforms.push({ translateY: translateY.value });
      transforms.push({ rotate: `${rotation}deg` });
    }

    transforms.push({ translateY: stackedTranslateY });
    transforms.push({ scale: stackedScale });

    return {
      transform: transforms,
      opacity: index === 0 ? 1 : 0.92 - index * 0.05,
      zIndex: totalCards - index,
      elevation: totalCards - index,
    };
  }, [index, stackedScale, stackedTranslateY, totalCards]);

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.card, animatedCardStyle]}>
        {item.photoUrl ? (
          <Image
            source={{ uri: item.photoUrl }}
            style={styles.photo}
            contentFit="cover"
            transition={0}
            cachePolicy="memory-disk"
          />
        ) : (
          <View style={[styles.photo, styles.photoPlaceholder]} />
        )}
        <View style={styles.overlay} pointerEvents="box-none">
          <View style={styles.contentContainer}>
            {/* Left Column */}
            <View style={styles.leftColumn}>
              {/* First Name and Last Name Initial */}
              <View style={styles.nameRow}>
                {/* Country Flag */}
                {item.country && (
                  <Text style={styles.countryFlag}>{getCountryFlag(item.country) + ' '}</Text>
                )}
                <Text style={styles.firstName}>{item.firstName || 'Unknown'}</Text>
                {item.lastName && (
                  <Text style={styles.lastNameInitial}> {item.lastName.charAt(0).toUpperCase()}.</Text>
                )}
                {item.age !== null && <Text style={styles.age}> {item.age}</Text>}
              </View>
              {/* Signs */}
              <View style={styles.signsRow}>
                {item.westernSign && (() => {
                  const spec = getWesternZodiacIcon(item.westernSign);
                  return (
                    <View style={styles.signGroup}>
                      {spec?.family === 'mci' && (
                        <MaterialCommunityIcons name={spec.name as any} size={16} color="#fff" />
                      )}
                      {spec?.family === 'fa5' && (
                        <FontAwesome5 name={spec.name as any} size={14} color="#fff" />
                      )}
                      <Text style={styles.sign}>{' '}{item.westernSign}</Text>
                    </View>
                  );
                })()}
                {item.westernSign && item.chineseSign && <Text style={styles.signSeparator}> | </Text>}
                {item.chineseSign && (() => {
                  const emoji = getChineseZodiacEmoji(item.chineseSign);
                  return (
                    <View style={styles.signGroup}>
                      {!!emoji && <Text style={styles.sign}>{emoji}</Text>}
                      <Text style={styles.sign}>{' '}{item.chineseSign}</Text>
                    </View>
                  );
                })()}
              </View>
              {/* Compatibility Percentage */}
              <View style={styles.compatibilityWrapper}>
                <Text style={styles.compatibility}>{item.compatibility}% Compatible</Text>
                <Text style={styles.compatibilityBreakdown}>
                  {`Western ${westernScore}% · Chinese ${chineseScore}%`}
                </Text>
              </View>
              {/* Bio/About Section - Max 2 lines ellipsed */}
              {item.bio && (
                <Text style={styles.bio} numberOfLines={2} ellipsizeMode="tail">
                  {item.bio}
                </Text>
              )}
            </View>

            {/* Right Column - Action Buttons */}
            <View style={styles.rightColumn}>
              <TouchableOpacity
                accessibilityLabel={item.isInHotlist ? 'Remove from hotlist' : 'Add to hotlist'}
                onPressIn={() => {
                  actionButtonPressed.value = true;
                }}
                onPressOut={() => {
                  setTimeout(() => {
                    actionButtonPressed.value = false;
                  }, 80);
                }}
                onPress={(e) => {
                  e.stopPropagation();
                  onHeartPress?.();
                }}
                style={[styles.actionButton, item.isInHotlist && styles.actionButtonActive]}
              >
                <Text style={styles.actionIcon}>❤️</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityLabel="Send message"
                onPressIn={() => {
                  actionButtonPressed.value = true;
                }}
                onPressOut={() => {
                  setTimeout(() => {
                    actionButtonPressed.value = false;
                  }, 80);
                }}
                onPress={(e) => {
                  e.stopPropagation();
                  onMessagePress?.();
                }}
                style={styles.actionButton}
              >
                <Text style={styles.actionIcon}>💬</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    width: '90%',
    maxWidth: 400,
    height: '75%',
    maxHeight: 600,
    alignSelf: 'center',
    borderRadius: 20,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    backgroundColor: '#e5e7eb',
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(53, 5, 82, 0.77)',
    padding: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  contentContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  leftColumn: {
    flex: 1,
    paddingRight: 16,
  },
  countryFlag: {
    fontSize: 24,
    marginBottom: 6,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  firstName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  lastNameInitial: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    opacity: 0.9,
  },
  age: {
    fontSize: 18,
    color: '#fff',
    opacity: 0.9,
  },
  signsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  signGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sign: {
    fontSize: 18,
    color: '#fff',
    opacity: 0.9,
  },
  signIcon: {
    opacity: 0.9,
  },
  signSeparator: {
    fontSize: 16,
    marginHorizontal: 4,
    color: '#fff',
    opacity: 0.1,
  },
  compatibility: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    fontWeight: '600',
    marginTop: 2,
  },
  compatibilityWrapper: {
    marginTop: 2,
  },
  compatibilityBreakdown: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  bio: {
    fontSize: 13,
    color: '#fff',
    opacity: 0.85,
    lineHeight: 18,
    marginTop: 8,
    maxHeight: 36, // 2 lines * 18 line height
  },
  rightColumn: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    paddingTop: 4, // Align with first three info items
  },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  actionButtonActive: {
    backgroundColor: 'rgba(220, 38, 38, 0.3)',
    borderColor: '#dc2626',
  },
  actionIcon: {
    fontSize: 22,
  },
});

