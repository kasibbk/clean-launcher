import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CARD_SIZES, COLORS, RADIUS } from '../../theme/tokens';
import { AppItem } from '../../types/launcher';
import { FocusableCard } from '../FocusableCard';

interface AppCardProps {
  app: AppItem;
  variant: 'favorite' | 'installed';
  isFavorited: boolean;
  hasTVPreferredFocus?: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onFocus: () => void;
}

export function AppCard({
  app,
  variant,
  isFavorited,
  hasTVPreferredFocus,
  onPress,
  onLongPress,
  onFocus,
}: AppCardProps) {
  const isFavorite = variant === 'favorite';
  const width = isFavorite ? CARD_SIZES.favoriteWidth : CARD_SIZES.installedWidth;
  const height = isFavorite ? CARD_SIZES.favoriteHeight : CARD_SIZES.installedHeight;
  const showBanner = Boolean(isFavorite && app.banner);

  return (
    <FocusableCard
      onPress={onPress}
      onLongPress={onLongPress}
      onFocus={onFocus}
      hasTVPreferredFocus={hasTVPreferredFocus}
      focusScale={isFavorite ? 1.07 : 1.06}
      focusBorderColor={COLORS.borderFocus}
      packageName={app.packageName}
      accessibilityLabel={`${app.name}${isFavorited ? ', favorited' : ''}. Long press for options.`}
      testID={`app-card-${variant}-${app.packageName}`}
      style={[
        styles.card,
        {
          width,
          height,
          borderRadius: isFavorite ? RADIUS.xl : RADIUS.lg,
        },
      ]}
    >
      {({ focused }) => (
        <View style={styles.inner}>
          {showBanner ? (
            <Image
              source={{ uri: app.banner }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
          ) : (
            <LinearGradient
              colors={[
                `${app.accentColor}${focused ? '52' : '30'}`,
                'rgba(18, 24, 38, 0.92)',
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          )}

          {showBanner && (
            <LinearGradient
              colors={['transparent', 'rgba(6, 8, 13, 0.85)']}
              locations={[0.45, 1]}
              style={StyleSheet.absoluteFill}
            />
          )}

          {isFavorited && !isFavorite && (
            <View style={styles.favBadge}>
              <Ionicons name="star" size={11} color={COLORS.accentGold} />
            </View>
          )}

          {isFavorite && (
            <View style={styles.favTag}>
              <Ionicons name="star" size={11} color={COLORS.accentGold} />
            </View>
          )}

          {!showBanner && (
            <View style={styles.content}>
              <View
                style={[
                  isFavorite ? styles.iconWrapFav : styles.iconWrapInstalled,
                  {
                    backgroundColor: app.icon
                      ? 'rgba(255, 255, 255, 0.08)'
                      : `${app.accentColor}2E`,
                  },
                ]}
              >
                {app.icon ? (
                  <Image
                    source={{ uri: app.icon }}
                    style={isFavorite ? styles.appIconFav : styles.appIconInstalled}
                    resizeMode="contain"
                  />
                ) : (
                  <Ionicons
                    name={(app.fallbackIcon || 'apps') as any}
                    size={isFavorite ? 30 : 26}
                    color={COLORS.textPrimary}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.label,
                  isFavorite ? styles.labelFav : styles.labelInstalled,
                ]}
                numberOfLines={1}
              >
                {app.name}
              </Text>
            </View>
          )}

          {showBanner && (
            <View style={styles.bannerFooter}>
              <Text style={styles.bannerLabel} numberOfLines={1}>
                {app.name}
              </Text>
            </View>
          )}
        </View>
      )}
    </FocusableCard>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  iconWrapFav: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  iconWrapInstalled: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  appIconFav: {
    width: 42,
    height: 42,
    borderRadius: 10,
  },
  appIconInstalled: {
    width: 36,
    height: 36,
    borderRadius: 9,
  },
  label: {
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  labelFav: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  labelInstalled: {
    fontSize: 13,
    fontWeight: '500',
  },
  bannerFooter: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 10,
  },
  bannerLabel: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  favBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(9, 12, 18, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favTag: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(9, 12, 18, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
