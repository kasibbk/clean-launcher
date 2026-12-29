import React, { useCallback, useRef } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../theme/tokens';
import { AppCategory, AppItem } from '../../types/launcher';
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
  title: string;
  apps: AppItem[];
  variant: 'favorite' | 'installed';
  isFavorite: (packageName: string) => boolean;
  onPressApp: (app: AppItem) => void;
  onLongPressApp: (app: AppItem) => void;
  onFocusApp: (app: AppItem) => void;
  preferredFirstFocus?: boolean;
  hint?: string;
  emptyMessage?: string;
  activeCategory?: AppCategory;
  onSelectCategory?: (category: AppCategory) => void;
}

export function AppRibbon({
  title,
  apps,
  variant,
  isFavorite,
  onPressApp,
  onLongPressApp,
  onFocusApp,
  preferredFirstFocus = false,
  hint,
  emptyMessage = 'No apps in this section yet.',
  activeCategory,
  onSelectCategory,
}: AppRibbonProps) {
  const flatListRef = useRef<FlatList<AppItem>>(null);
  const itemGap = variant === 'favorite' ? 18 : 14;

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

  return (
    <TvFocusGuide autoFocus style={styles.section}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{apps.length}</Text>
          </View>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>

        {activeCategory && onSelectCategory ? (
          <View style={styles.filterRow}>
            {CATEGORY_OPTIONS.map((option) => {
              const selected = option.id === activeCategory;
              return (
                <FocusableCard
                  key={option.id}
                  onPress={() => onSelectCategory(option.id)}
                  focusScale={1.06}
                  style={[
                    styles.filterPill,
                    selected && styles.filterPillActive,
                  ]}
                  focusedStyle={styles.filterPillFocused}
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
        ) : null}
      </View>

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
              hasTVPreferredFocus={preferredFirstFocus && index === 0}
              onPress={() => onPressApp(item)}
              onLongPress={() => onLongPressApp(item)}
              onFocus={() => handleCardFocus(item, index)}
            />
          )}
        />
      )}
    </TvFocusGuide>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: SPACING.screenX,
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: TYPOGRAPHY.sectionTitle,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glassStrong,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  countText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  hint: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginLeft: 6,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glassSubtle,
    borderColor: COLORS.borderSubtle,
  },
  filterPillActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
  },
  filterPillFocused: {
    backgroundColor: COLORS.glassStrong,
  },
  filterText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: COLORS.textPrimary,
  },
  listContent: {
    paddingHorizontal: SPACING.screenX,
    paddingVertical: 16,
  },
  emptyBox: {
    marginHorizontal: SPACING.screenX,
    marginVertical: 12,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.glassSubtle,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 14,
  },
});
