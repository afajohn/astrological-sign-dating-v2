import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons, FontAwesome5 } from '@expo/vector-icons';
import { getWesternZodiacIcon, getChineseZodiacEmoji } from '../lib/utils/zodiacIcons';

type GridCardProps = {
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
  onCardPress?: () => void;
  onHeartPress?: () => void;
  onMessagePress?: () => void;
};

const getCountryFlag = (country: string | null): string => {
  if (country === 'Philippines') return '🇵🇭';
  if (country === 'Thailand') return '🇹🇭';
  return '🏳️';
};

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_MARGIN = 8;
const PADDING = 16;
const CARD_WIDTH = (SCREEN_WIDTH - PADDING * 2 - CARD_MARGIN) / 2;

export const GridCard: React.FC<GridCardProps> = ({
  item,
  onCardPress,
  onHeartPress,
  onMessagePress,
}) => {
  const westernIcon = item.westernSign ? getWesternZodiacIcon(item.westernSign) : null;
  const chineseEmoji = item.chineseSign ? getChineseZodiacEmoji(item.chineseSign) : null;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onCardPress}
      activeOpacity={0.9}
    >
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
          {/* Top actions */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, item.isInHotlist && styles.actionButtonActive]}
              onPress={(e) => {
                e.stopPropagation();
                onHeartPress?.();
              }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons
                name={item.isInHotlist ? 'heart' : 'heart-outline'}
                size={18}
                color="#fff"
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={(e) => {
                e.stopPropagation();
                onMessagePress?.();
              }}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="message-text-outline" size={18} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Bottom content */}
          <View style={styles.bottomContent}>
            <View style={styles.nameRow}>
              {item.country && (
                <Text style={styles.countryFlag}>{getCountryFlag(item.country) + ' '}</Text>
              )}
              <Text style={styles.firstName} numberOfLines={1}>
                {item.firstName || 'Unknown'}
              </Text>
              {item.lastName && (
                <Text style={styles.lastNameInitial}>
                  {' '}
                  {item.lastName.charAt(0).toUpperCase()}.
                </Text>
              )}
              {item.age !== null && <Text style={styles.age}> {item.age}</Text>}
            </View>

            {item.westernSign || item.chineseSign ? (
              <View style={styles.signsRow}>
                {item.westernSign && westernIcon && (
                  <View style={styles.signGroup}>
                    {westernIcon.family === 'mci' && (
                      <MaterialCommunityIcons
                        name={westernIcon.name as any}
                        size={14}
                        color="#fff"
                        style={styles.signIcon}
                      />
                    )}
                    {westernIcon.family === 'fa5' && (
                      <FontAwesome5 name={westernIcon.name as any} size={13} color="#fff" style={styles.signIcon} />
                    )}
                    <Text style={styles.sign}>{item.westernSign}</Text>
                  </View>
                )}
                {item.westernSign && item.chineseSign && (
                  <Text style={styles.signSeparator}>•</Text>
                )}
                {item.chineseSign && chineseEmoji && (
                  <View style={styles.signGroup}>
                    <Text style={styles.signEmoji}>{chineseEmoji}</Text>
                    <Text style={styles.sign}>{item.chineseSign}</Text>
                  </View>
                )}
              </View>
            ) : null}

            <View style={styles.compatibilityWrapper}>
              <Text style={styles.compatibility}>
                {item.compatibility}% Match
              </Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.4,
    borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
    overflow: 'hidden',
    marginBottom: CARD_MARGIN,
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
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'space-between',
    padding: 10,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'space-between',
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    alignItems: 'flex-start',
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  actionButtonActive: {
    backgroundColor: 'rgba(220, 38, 38, 0.3)',
    borderColor: '#dc2626',
  },
  bottomContent: {
    paddingTop: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  countryFlag: {
    fontSize: 16,
  },
  firstName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  lastNameInitial: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    opacity: 0.9,
  },
  age: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
  },
  signsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  signGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  sign: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
  },
  signIcon: {
    opacity: 0.9,
  },
  signEmoji: {
    fontSize: 12,
    marginRight: 2,
  },
  signSeparator: {
    fontSize: 12,
    marginHorizontal: 4,
    color: '#fff',
    opacity: 0.3,
  },
  compatibility: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
    fontWeight: '600',
  },
  compatibilityWrapper: {
    marginTop: 2,
  },
});

