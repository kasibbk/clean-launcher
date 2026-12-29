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
  const hasBanner = Boolean(app.banner);
  const hasIcon = Boolean(app.icon);

  return (
    <FocusableCard
      onPress={onPress}
      onLongPress={onLongPress}
      onFocus={onFocus}
      hasTVPreferredFocus={hasTVPreferredFocus}
      focusScale={isFavorite ? 1.09 : 1.08}
      focusBorderColor={COLORS.borderFocus}
      packageName={app.packageName}
      accessibilityLabel={`${app.name}${isFavorited ? ', favorited' : ''}. Long press for options.`}
      testID={`app-card-${variant}-${app.packageName}`}
      style={[
        styles.card,
        {
          width,
          height,
          borderRadius: isFavorite ? 12 : 10,
        },
      ]}
    >
      {({ focused }) => (
        <View style={styles.inner}>
          {hasBanner ? (
            <>
              <Image
                source={{ uri: app.banner }}
                style={StyleSheet.absoluteFill}
                resizeMode="cover"
              />
              <LinearGradient
                colors={['transparent', 'rgba(5, 8, 14, 0.82)']}
                locations={[0.52, 1]}
                style={StyleSheet.absoluteFill}
              />
            </>
          ) : hasIcon ? (
            <>
              <Image
                source={{ uri: app.icon }}
                style={[StyleSheet.absoluteFill, styles.iconBackdrop]}
                resizeMode="cover"
                blurRadius={14}
              />
              <LinearGradient
                colors={[
                  `${app.accentColor}${focused ? '40' : '28'}`,
                  'rgba(6, 9, 15, 0.62)',
                  'rgba(5, 8, 14, 0.88)',
                ]}
                locations={[0, 0.55, 1]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.iconHeroWrap}>
                <Image
                  source={{ uri: app.icon }}
                  style={isFavorite ? styles.heroIconFav : styles.heroIconInstalled}
                  resizeMode="contain"
                />
              </View>
            </>
          ) : (
            <>
              <LinearGradient
                colors={[
                  `${app.accentColor}${focused ? 'D8' : 'A8'}`,
                  `${app.accentColor}52`,
                  'rgba(10, 14, 22, 0.94)',
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.watermarkWrap} pointerEvents="none">
                <Ionicons
                  name={(app.fallbackIcon || 'apps') as any}
                  size={isFavorite ? 68 : 58}
                  color="rgba(255, 255, 255, 0.16)"
                />
              </View>
              <View style={styles.emblemWrap}>
                <Ionicons
                  name={(app.fallbackIcon || 'apps') as any}
                  size={isFavorite ? 26 : 22}
                  color={COLORS.textPrimary}
                />
              </View>
              <LinearGradient
                colors={['transparent', 'rgba(5, 8, 14, 0.72)']}
                locations={[0.48, 1]}
                style={StyleSheet.absoluteFill}
              />
            </>
          )}

          {(isFavorited || isFavorite) && (
            <View style={styles.starBadge}>
              <Ionicons name="star" size={8} color={COLORS.accentGold} />
            </View>
          )}

          <View style={styles.bannerFooter}>
            <Text
              style={[
                styles.bannerLabel,
                isFavorite ? styles.bannerLabelFav : styles.bannerLabelInstalled,
              ]}
              numberOfLines={1}
            >
              {app.name}
            </Text>
          </View>
        </View>
      )}
    </FocusableCard>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    backgroundColor: '#0F1522',
    borderColor: COLORS.borderSubtle,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 6,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconBackdrop: {
    opacity: 0.58,
    transform: [{ scale: 1.25 }],
  },
  iconHeroWrap: {
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconFav: {
    width: 42,
    height: 42,
    borderRadius: 10,
  },
  heroIconInstalled: {
    width: 36,
    height: 36,
    borderRadius: 8,
  },
  watermarkWrap: {
    position: 'absolute',
    right: -10,
    top: -10,
    transform: [{ rotate: '-14deg' }],
  },
  emblemWrap: {
    position: 'absolute',
    left: 10,
    top: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerFooter: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 5,
  },
  bannerLabel: {
    color: COLORS.textPrimary,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  bannerLabelFav: {
    fontSize: 11,
    letterSpacing: 0.15,
  },
  bannerLabelInstalled: {
    fontSize: 10.5,
  },
  starBadge: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 16,
    height: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(9, 12, 18, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
