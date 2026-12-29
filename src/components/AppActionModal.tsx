import React from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../theme/tokens';
import { AppItem } from '../types/launcher';
import { FocusableCard } from './FocusableCard';

interface AppActionModalProps {
  app: AppItem | null;
  isFavorited: boolean;
  canMoveLeft: boolean;
  canMoveRight: boolean;
  isNative: boolean;
  onClose: () => void;
  onLaunch: (app: AppItem) => void;
  onToggleFavorite: (app: AppItem) => void;
  onMoveLeft: (app: AppItem) => void;
  onMoveRight: (app: AppItem) => void;
  onOpenAppInfo: (app: AppItem) => void;
}

export function AppActionModal({
  app,
  isFavorited,
  canMoveLeft,
  canMoveRight,
  isNative,
  onClose,
  onLaunch,
  onToggleFavorite,
  onMoveLeft,
  onMoveRight,
  onOpenAppInfo,
}: AppActionModalProps) {
  if (!app) return null;

  return (
    <Modal
      visible={Boolean(app)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.panel} onPress={() => {}}>
          <View style={styles.header}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: `${app.accentColor}2E` },
              ]}
            >
              {app.icon ? (
                <Image source={{ uri: app.icon }} style={styles.iconImage} />
              ) : (
                <Ionicons
                  name={(app.fallbackIcon || 'apps') as any}
                  size={28}
                  color={COLORS.textPrimary}
                />
              )}
            </View>
            <View style={styles.meta}>
              <Text style={styles.title} numberOfLines={1}>
                {app.name}
              </Text>
              <Text style={styles.pkg} numberOfLines={1}>
                {app.packageName}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <FocusableCard
              hasTVPreferredFocus
              focusScale={1.03}
              onPress={() => {
                onLaunch(app);
                onClose();
              }}
              style={[styles.actionBtn, styles.primaryBtn]}
              focusedStyle={styles.primaryBtnFocused}
            >
              <Ionicons name="play" size={18} color={COLORS.background} />
              <Text style={styles.primaryText}>Launch App</Text>
            </FocusableCard>

            <FocusableCard
              focusScale={1.03}
              onPress={() => {
                onToggleFavorite(app);
                onClose();
              }}
              style={styles.actionBtn}
              focusedStyle={styles.actionBtnFocused}
            >
              <Ionicons
                name={isFavorited ? 'star-outline' : 'star'}
                size={18}
                color={COLORS.accentGold}
              />
              <Text style={styles.actionText}>
                {isFavorited ? 'Remove from Favorites' : 'Add to Favorites'}
              </Text>
            </FocusableCard>

            {isFavorited && (canMoveLeft || canMoveRight) ? (
              <View style={styles.moveRow}>
                <FocusableCard
                  disabled={!canMoveLeft}
                  focusScale={1.03}
                  onPress={() => onMoveLeft(app)}
                  style={[
                    styles.actionBtn,
                    styles.halfBtn,
                    !canMoveLeft && styles.disabledBtn,
                  ]}
                  focusedStyle={styles.actionBtnFocused}
                >
                  <Ionicons name="arrow-back" size={17} color={COLORS.textPrimary} />
                  <Text style={styles.actionText}>Move Left</Text>
                </FocusableCard>

                <FocusableCard
                  disabled={!canMoveRight}
                  focusScale={1.03}
                  onPress={() => onMoveRight(app)}
                  style={[
                    styles.actionBtn,
                    styles.halfBtn,
                    !canMoveRight && styles.disabledBtn,
                  ]}
                  focusedStyle={styles.actionBtnFocused}
                >
                  <Ionicons name="arrow-forward" size={17} color={COLORS.textPrimary} />
                  <Text style={styles.actionText}>Move Right</Text>
                </FocusableCard>
              </View>
            ) : null}

            {isNative ? (
              <FocusableCard
                focusScale={1.03}
                onPress={() => {
                  onOpenAppInfo(app);
                  onClose();
                }}
                style={styles.actionBtn}
                focusedStyle={styles.actionBtnFocused}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.actionText}>App Info</Text>
              </FocusableCard>
            ) : null}

            <FocusableCard
              focusScale={1.03}
              onPress={onClose}
              style={styles.actionBtn}
              focusedStyle={styles.actionBtnFocused}
            >
              <Ionicons name="close" size={18} color={COLORS.textSecondary} />
              <Text style={styles.actionTextMuted}>Close</Text>
            </FocusableCard>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 7, 12, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  panel: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#111622',
    borderRadius: RADIUS.banner,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  iconImage: {
    width: 40,
    height: 40,
    borderRadius: 9,
  },
  meta: {
    flex: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '600',
  },
  pkg: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  actions: {
    gap: 10,
  },
  moveRow: {
    flexDirection: 'row',
    gap: 10,
  },
  halfBtn: {
    flex: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.glass,
    borderColor: COLORS.borderSubtle,
  },
  actionBtnFocused: {
    backgroundColor: COLORS.glassStrong,
  },
  primaryBtn: {
    backgroundColor: COLORS.textPrimary,
  },
  primaryBtnFocused: {
    backgroundColor: COLORS.accentBlue,
  },
  disabledBtn: {
    opacity: 0.35,
  },
  primaryText: {
    color: COLORS.background,
    fontSize: 15,
    fontWeight: '700',
  },
  actionText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  actionTextMuted: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
});
