import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../../theme/tokens';
import { MediaTrack } from '../../types/launcher';
import { FocusableCard } from '../FocusableCard';

interface MediaControlsWidgetProps {
  track: MediaTrack;
  isPlaying: boolean;
  volume: number;
  maxVolume: number;
  isMuted: boolean;
  isNativeMode: boolean;
  onPlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onVolumeDown: () => void;
  onVolumeUp: () => void;
  onToggleMute: () => void;
}

export function MediaControlsWidget({
  track,
  isPlaying,
  volume,
  maxVolume,
  isMuted,
  isNativeMode,
  onPlayPause,
  onPrevious,
  onNext,
  onVolumeDown,
  onVolumeUp,
  onToggleMute,
}: MediaControlsWidgetProps) {
  const safeMax = Math.max(maxVolume, 1);
  const volumeRatio = isMuted ? 0 : Math.min(1, Math.max(0, volume / safeMax));

  return (
    <View style={styles.container}>
      <View style={styles.nowPlayingRow}>
        <View
          style={[
            styles.artBadge,
            { backgroundColor: `${track.accentColor}26`, borderColor: `${track.accentColor}55` },
          ]}
        >
          <Ionicons
            name={isPlaying ? 'musical-notes' : 'pause'}
            size={18}
            color={track.accentColor}
          />
        </View>
        <View style={styles.trackMeta}>
          <Text style={styles.trackTitle} numberOfLines={1}>
            {track.title}
          </Text>
          <Text style={styles.trackSub} numberOfLines={1}>
            {track.artist} · {isNativeMode ? 'TV Media' : track.sourceApp}
          </Text>
        </View>
      </View>

      <View style={styles.controlsRow}>
        <View style={styles.transport}>
          <FocusableCard
            onPress={onPrevious}
            focusScale={1.12}
            style={styles.iconBtn}
            focusedStyle={styles.iconBtnFocused}
            accessibilityLabel="Previous track"
            testID="media-prev"
          >
            <Ionicons name="play-skip-back" size={16} color={COLORS.textPrimary} />
          </FocusableCard>

          <FocusableCard
            onPress={onPlayPause}
            focusScale={1.12}
            style={styles.playBtn}
            focusedStyle={styles.playBtnFocused}
            accessibilityLabel={isPlaying ? 'Pause media' : 'Play media'}
            testID="media-play-pause"
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={18}
              color={COLORS.background}
            />
          </FocusableCard>

          <FocusableCard
            onPress={onNext}
            focusScale={1.12}
            style={styles.iconBtn}
            focusedStyle={styles.iconBtnFocused}
            accessibilityLabel="Next track"
            testID="media-next"
          >
            <Ionicons name="play-skip-forward" size={16} color={COLORS.textPrimary} />
          </FocusableCard>
        </View>

        <View style={styles.volumeGroup}>
          <FocusableCard
            onPress={onToggleMute}
            focusScale={1.12}
            style={styles.iconBtnSmall}
            focusedStyle={styles.iconBtnFocused}
            accessibilityLabel={isMuted ? 'Unmute audio' : 'Mute audio'}
            testID="media-mute"
          >
            <Ionicons
              name={isMuted || volume === 0 ? 'volume-mute' : volumeRatio < 0.5 ? 'volume-low' : 'volume-high'}
              size={15}
              color={isMuted ? COLORS.danger : COLORS.textSecondary}
            />
          </FocusableCard>

          <FocusableCard
            onPress={onVolumeDown}
            focusScale={1.12}
            style={styles.iconBtnTiny}
            focusedStyle={styles.iconBtnFocused}
            accessibilityLabel="Decrease volume"
            testID="media-vol-down"
          >
            <Ionicons name="remove" size={13} color={COLORS.textSecondary} />
          </FocusableCard>

          <View style={styles.volumeTrack}>
            <View
              style={[
                styles.volumeFill,
                {
                  width: `${Math.round(volumeRatio * 100)}%`,
                  backgroundColor: isMuted ? COLORS.danger : COLORS.accentBlue,
                },
              ]}
            />
          </View>

          <FocusableCard
            onPress={onVolumeUp}
            focusScale={1.12}
            style={styles.iconBtnTiny}
            focusedStyle={styles.iconBtnFocused}
            accessibilityLabel="Increase volume"
            testID="media-vol-up"
          >
            <Ionicons name="add" size={13} color={COLORS.textSecondary} />
          </FocusableCard>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minWidth: 280,
    maxWidth: 410,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.glassSubtle,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'space-between',
    gap: 10,
  },
  nowPlayingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  artBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  trackMeta: {
    flex: 1,
  },
  trackTitle: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
  },
  trackSub: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnSmall: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnTiny: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnFocused: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.textPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnFocused: {
    backgroundColor: COLORS.accentBlue,
  },
  volumeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  volumeTrack: {
    width: 56,
    height: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    overflow: 'hidden',
  },
  volumeFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
  },
});
