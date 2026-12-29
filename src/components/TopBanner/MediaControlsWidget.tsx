import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../../theme/tokens';
import { MediaTrack } from '../../types/launcher';
import { FocusableCard } from '../FocusableCard';

interface MediaControlsWidgetProps {
  track: MediaTrack | null;
  isPlaying: boolean;
  isMuted: boolean;
  isNativeMode: boolean;
  hasMediaAccess: boolean;
  onOpenMediaAccessSettings: () => void;
  onPlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleMute: () => void;
}

export function MediaControlsWidget({
  track,
  isPlaying,
  isMuted,
  isNativeMode,
  hasMediaAccess,
  onOpenMediaAccessSettings,
  onPlayPause,
  onPrevious,
  onNext,
  onToggleMute,
}: MediaControlsWidgetProps) {
  const needsPermission = isNativeMode && !hasMediaAccess;
  const accent = track?.accentColor ?? COLORS.accentBlue;

  const infoContent = (
    <View style={styles.nowPlayingRow}>
      <View
        style={[
          styles.artBadge,
          { backgroundColor: `${accent}26`, borderColor: `${accent}55` },
        ]}
      >
        {track?.artwork ? (
          <Image source={{ uri: track.artwork }} style={styles.artImage} resizeMode="cover" />
        ) : (
          <Ionicons
            name={
              needsPermission
                ? 'lock-open-outline'
                : !track
                ? 'musical-notes-outline'
                : isPlaying
                ? 'musical-notes'
                : 'pause'
            }
            size={13}
            color={needsPermission ? COLORS.accentGold : accent}
          />
        )}
      </View>
      <View style={styles.trackMeta}>
        <Text style={styles.trackTitle} numberOfLines={1}>
          {needsPermission
            ? 'Enable Live Track Info'
            : track
            ? track.title
            : 'Nothing Playing'}
        </Text>
        <Text style={styles.trackSub} numberOfLines={1}>
          {needsPermission
            ? 'Press to allow Notification Access'
            : track
            ? `${track.artist} · ${track.sourceApp}`
            : 'Start Spotify, YouTube Music, or media'}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {needsPermission ? (
        <FocusableCard
          onPress={onOpenMediaAccessSettings}
          focusScale={1.02}
          style={styles.permissionBtn}
          focusedStyle={styles.iconBtnFocused}
          accessibilityLabel="Allow Notification Access to display live track details"
          testID="media-enable-access"
        >
          {infoContent}
        </FocusableCard>
      ) : (
        infoContent
      )}

      <View style={styles.controlsRow}>
        <View style={styles.transport}>
          <FocusableCard
            onPress={onPrevious}
            focusScale={1.1}
            style={styles.iconBtn}
            focusedStyle={styles.iconBtnFocused}
            accessibilityLabel="Previous track"
            testID="media-prev"
          >
            <Ionicons name="play-skip-back" size={14} color={COLORS.textPrimary} />
          </FocusableCard>

          <FocusableCard
            onPress={onPlayPause}
            focusScale={1.1}
            style={styles.playBtn}
            focusedStyle={styles.playBtnFocused}
            accessibilityLabel={isPlaying ? 'Pause media' : 'Play media'}
            testID="media-play-pause"
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={16}
              color={COLORS.background}
            />
          </FocusableCard>

          <FocusableCard
            onPress={onNext}
            focusScale={1.1}
            style={styles.iconBtn}
            focusedStyle={styles.iconBtnFocused}
            accessibilityLabel="Next track"
            testID="media-next"
          >
            <Ionicons name="play-skip-forward" size={14} color={COLORS.textPrimary} />
          </FocusableCard>
        </View>

        <FocusableCard
          onPress={onToggleMute}
          focusScale={1.1}
          style={styles.iconBtnSmall}
          focusedStyle={styles.iconBtnFocused}
          accessibilityLabel={isMuted ? 'Unmute audio' : 'Mute audio'}
          testID="media-mute"
        >
          <Ionicons
            name={isMuted ? 'volume-mute' : 'volume-high'}
            size={14}
            color={isMuted ? COLORS.danger : COLORS.textSecondary}
          />
        </FocusableCard>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: 82,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.bannerGlass,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 8,
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
  },
  permissionBtn: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.28)',
    backgroundColor: 'rgba(251, 191, 36, 0.08)',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  nowPlayingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  artBadge: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    overflow: 'hidden',
    flexShrink: 0,
  },
  artImage: {
    width: '100%',
    height: '100%',
  },
  trackMeta: {
    flex: 1,
    minWidth: 0,
  },
  trackTitle: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  trackSub: {
    color: COLORS.textMuted,
    fontSize: 10,
    marginTop: 0,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    width: '100%',
  },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  iconBtn: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnSmall: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconBtnFocused: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  playBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnFocused: {
    backgroundColor: COLORS.accentBlue,
  },
});
