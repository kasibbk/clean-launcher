import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormattedTime } from '../../hooks/useClock';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';
import { MediaTrack, WeatherData } from '../../types/launcher';
import { FocusableCard } from '../FocusableCard';
import { TvFocusGuide } from '../TvFocusGuide';
import { DateTimeWidget } from './DateTimeWidget';
import { MediaControlsWidget } from './MediaControlsWidget';
import { WeatherWidget } from './WeatherWidget';

interface TopBannerProps {
  time: FormattedTime;
  dateLabel: string;
  greeting: string;
  weather: WeatherData;
  weatherLoading: boolean;
  tempUnit: 'C' | 'F';
  onRefreshWeather: () => void;
  track: MediaTrack;
  isPlaying: boolean;
  volume: number;
  maxVolume: number;
  isMuted: boolean;
  isNativeMedia: boolean;
  onPlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onVolumeDown: () => void;
  onVolumeUp: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
}

export function TopBanner({
  time,
  dateLabel,
  greeting,
  weather,
  weatherLoading,
  tempUnit,
  onRefreshWeather,
  track,
  isPlaying,
  volume,
  maxVolume,
  isMuted,
  isNativeMedia,
  onPlayPause,
  onPrevious,
  onNext,
  onVolumeDown,
  onVolumeUp,
  onToggleMute,
  onOpenSettings,
}: TopBannerProps) {
  return (
    <TvFocusGuide style={styles.wrapper}>
      <View style={styles.banner}>
        <DateTimeWidget time={time} dateLabel={dateLabel} greeting={greeting} />

        <View style={styles.divider} />

        <WeatherWidget
          weather={weather}
          tempUnit={tempUnit}
          loading={weatherLoading}
          onRefresh={onRefreshWeather}
        />

        <MediaControlsWidget
          track={track}
          isPlaying={isPlaying}
          volume={volume}
          maxVolume={maxVolume}
          isMuted={isMuted}
          isNativeMode={isNativeMedia}
          onPlayPause={onPlayPause}
          onPrevious={onPrevious}
          onNext={onNext}
          onVolumeDown={onVolumeDown}
          onVolumeUp={onVolumeUp}
          onToggleMute={onToggleMute}
        />

        <FocusableCard
          onPress={onOpenSettings}
          focusScale={1.08}
          style={styles.settingsBtn}
          focusedStyle={styles.settingsBtnFocused}
          accessibilityLabel="Open launcher settings"
          testID="banner-settings-btn"
        >
          {({ focused }) => (
            <Ionicons
              name="settings-outline"
              size={22}
              color={focused ? COLORS.textPrimary : COLORS.textSecondary}
            />
          )}
        </FocusableCard>
      </View>
    </TvFocusGuide>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: SPACING.screenX,
    paddingTop: SPACING.screenY,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 18,
    paddingHorizontal: 26,
    paddingVertical: 18,
    borderRadius: RADIUS.banner,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  divider: {
    width: 1,
    height: 62,
    backgroundColor: COLORS.borderSubtle,
  },
  settingsBtn: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glassSubtle,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingsBtnFocused: {
    backgroundColor: COLORS.glassStrong,
  },
});
