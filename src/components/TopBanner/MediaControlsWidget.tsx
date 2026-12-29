import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../../theme/tokens';
import { MediaTrack } from '../../types/launcher';
import { FocusableCard } from '../FocusableCard';

interface MediaControlsWidgetProps {
  track: MediaTrack;
  isPlaying: boolean;
  isMuted: boolean;
  isNativeMode: boolean;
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
  onPlayPause,
  onPrevious,
  onNext,
  onToggleMute,
}: MediaControlsWidgetProps) {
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
            size={13}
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
    flexShrink: 0,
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
