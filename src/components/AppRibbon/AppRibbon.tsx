import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, FlatList, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';
import { ActiveRibbon, AppCategory, AppItem } from '../../types/launcher';
import { FocusableCard } from '../FocusableCard';
import { TvFocusGuide } from '../TvFocusGuide';
import { AppCard } from './AppCard';

const CATEGORY_OPTIONS: Array<{ id: AppCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'video', label: 'Video' },
  { id: 'music', label: 'Music' },
  { id: 'game', label: 'Games' },
  { id: 'apps', label: 'Apps' },
];

interface AppRibbonProps {
  activeRibbon: ActiveRibbon;
  onSelectRibbon: (ribbon: ActiveRibbon) => void;
  favoriteApps: AppItem[];
  installedApps: AppItem[];
  totalInstalledCount: number;
  isFavorite: (packageName: string) => boolean;
  onPressApp: (app: AppItem) => void;
  onLongPressApp: (app: AppItem) => void;
  onFocusApp: (app: AppItem) => void;
  activeCategory: AppCategory;
  onSelectCategory: (category: AppCategory) => void;
}

export function AppRibbon({
  activeRibbon,
  onSelectRibbon,
  favoriteApps,
  installedApps,
  totalInstalledCount,
  isFavorite,
  onPressApp,
  onLongPressApp,
  onFocusApp,
  activeCategory,
  onSelectCategory,
}: AppRibbonProps) {
  const flatListRef = useRef<FlatList<AppItem>>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const isInitialMount = useRef(true);

  const apps = activeRibbon === 'favorites' ? favoriteApps : installedApps;
  const variant = activeRibbon === 'favorites' ? 'favorite' : 'installed';
  const itemGap = activeRibbon === 'favorites' ? 12 : 10;

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }
    fadeAnim.setValue(0.15);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 150,
      useNativeDriver: Platform.OS !== 'web',
    }).start();

    try {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
    } catch {
      // Ignore if list is empty
    }
  }, [activeRibbon, fadeAnim]);

  const handleCardFocus = useCallback(
    (app: AppItem, index: number) => {
      onFocusApp(app);
      try {
        flatListRef.current?.scrollToIndex({
          index,
          animated: true,
          viewPosition: 0.25,
        });
      } catch {
        // Handled by onScrollToIndexFailed
      }
    },
    [onFocusApp]
  );

  const emptyMessage =
    activeRibbon === 'favorites'
      ? 'Long-press any app in Installed Apps to pin it here.'
      : 'No apps found in this category.';

  return (
    <TvFocusGuide autoFocus style={styles.dock}>
      <View style={styles.header}>
        <View style={styles.tabsRow}>
          <FocusableCard
            onPress={() => onSelectRibbon('favorites')}
            onFocus={() => onSelectRibbon('favorites')}
            focusScale={1.04}
            style={[
              styles.tabPill,
              activeRibbon === 'favorites' && styles.tabPillActive,
            ]}
            focusedStyle={styles.tabPillFocused}
            accessibilityLabel={`Favorites ribbon, ${favoriteApps.length} apps`}
            testID="ribbon-tab-favorites"
          >
            <View style={styles.tabInner}>
              <Ionicons
                name="star"
                size={13}
                color={
                  activeRibbon === 'favorites'
                    ? COLORS.accentGold
                    : COLORS.textMuted
                }
              />
              <Text
                style={[
                  styles.tabText,
                  activeRibbon === 'favorites' && styles.tabTextActive,
                ]}
              >
                Favorites
              </Text>
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{favoriteApps.length}</Text>
              </View>
            </View>
          </FocusableCard>

          <FocusableCard
            onPress={() => onSelectRibbon('installed')}
            onFocus={() => onSelectRibbon('installed')}
            focusScale={1.04}
            style={[
              styles.tabPill,
              activeRibbon === 'installed' && styles.tabPillActive,
            ]}
            focusedStyle={styles.tabPillFocused}
            accessibilityLabel={`Installed Apps ribbon, ${totalInstalledCount} apps`}
            testID="ribbon-tab-installed"
          >
            <View style={styles.tabInner}>
              <Ionicons
                name="grid"
                size={13}
                color={
                  activeRibbon === 'installed'
                    ? COLORS.accentBlue
                    : COLORS.textMuted
                }
              />
              <Text
                style={[
                  styles.tabText,
                  activeRibbon === 'installed' && styles.tabTextActive,
                ]}
              >
                Installed Apps
              </Text>
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{totalInstalledCount}</Text>
              </View>
            </View>
          </FocusableCard>
        </View>

        {activeRibbon === 'favorites' ? (
          <Text style={styles.hint}>
            {Platform.OS === 'web'
              ? 'Press F for options'
              : 'Hold OK to arrange'}
          </Text>
        ) : (
          <View style={styles.filterRow}>
            {CATEGORY_OPTIONS.map((option) => {
              const selected = option.id === activeCategory;
              return (
                <FocusableCard
                  key={option.id}
                  onPress={() => onSelectCategory(option.id)}
                  focusScale={1.05}
                  style={[
                    styles.filterPill,
                    selected && styles.filterPillActive,
                  ]}
                  focusedStyle={styles.tabPillFocused}
                  accessibilityLabel={`Filter by ${option.label}`}
                  testID={`filter-pill-${option.id}`}
                >
                  <Text
                    style={[
                      styles.filterText,
                      selected && styles.filterTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </FocusableCard>
              );
            })}
          </View>
        )}
      </View>

      <Animated.View style={[styles.ribbonStage, { opacity: fadeAnim }]}>
        {apps.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>{emptyMessage}</Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={apps}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => `${variant}-${item.packageName}`}
            contentContainerStyle={[styles.listContent, { gap: itemGap }]}
            removeClippedSubviews={false}
            onScrollToIndexFailed={({ index }) => {
              setTimeout(() => {
                flatListRef.current?.scrollToIndex({
                  index,
                  animated: true,
                  viewPosition: 0.25,
                });
              }, 120);
            }}
            renderItem={({ item, index }) => (
              <AppCard
                app={item}
                variant={variant}
                isFavorited={isFavorite(item.packageName)}
                hasTVPreferredFocus={activeRibbon === 'favorites' && index === 0}
                onPress={() => onPressApp(item)}
                onLongPress={() => onLongPressApp(item)}
                onFocus={() => handleCardFocus(item, index)}
              />
            )}
          />
        )}
      </Animated.View>
    </TvFocusGuide>
  );
}

const styles = StyleSheet.create({
  dock: {
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: SPACING.screenX,
    marginBottom: 4,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(10, 14, 22, 0.56)',
    borderColor: COLORS.borderSubtle,
  },
  tabPillActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  tabPillFocused: {
    backgroundColor: COLORS.glassStrong,
  },
  tabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tabText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  tabTextActive: {
    color: COLORS.textPrimary,
  },
  countBadge: {
    paddingHorizontal: 6,
    paddingVertical: 0,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
  },
  countText: {
    color: COLORS.textSecondary,
    fontSize: 10.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  hint: {
    color: COLORS.textSecondary,
    fontSize: 10.5,
    opacity: 0.78,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(10, 14, 22, 0.52)',
    borderColor: COLORS.borderSubtle,
  },
  filterPillActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.24)',
    borderColor: 'rgba(56, 189, 248, 0.52)',
  },
  filterText: {
    color: COLORS.textSecondary,
    fontSize: 10.5,
    fontWeight: '600',
  },
  filterTextActive: {
    color: COLORS.textPrimary,
  },
  ribbonStage: {
    height: 94,
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: SPACING.screenX,
    paddingVertical: 8,
    alignItems: 'center',
  },
  emptyBox: {
    marginHorizontal: SPACING.screenX,
    height: 76,
    paddingHorizontal: 20,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(10, 14, 22, 0.58)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
});
