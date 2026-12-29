import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FormattedTime } from '../../hooks/useClock';
import { COLORS, RADIUS, SPACING } from '../../theme/tokens';
import {
  CalendarDesign,
  CalendarEvent,
  MediaTrack,
  WeatherData,
} from '../../types/launcher';
import { FocusableCard } from '../FocusableCard';
import { TvFocusGuide } from '../TvFocusGuide';
import { CalendarWidget } from './CalendarWidget';
import { DateTimeWidget } from './DateTimeWidget';
import { MediaControlsWidget } from './MediaControlsWidget';
import { WeatherWidget } from './WeatherWidget';

interface TopBannerProps {
  today: Date;
  time: FormattedTime;
  dateLabel: string;
  greeting: string;
  weather: WeatherData;
  weatherLoading: boolean;
  tempUnit: 'C' | 'F';
  use24Hour: boolean;
  onRefreshWeather: () => void;
  calendarDesign: CalendarDesign;
  hasConnectedCalendars: boolean;
  connectedCalendarCount: number;
  calendarEvents: CalendarEvent[];
  calendarLoading: boolean;
  onOpenCalendarModal: (selectedDate?: Date) => void;
  onOpenCalendarSettings: () => void;
  track: MediaTrack | null;
  isPlaying: boolean;
  isMuted: boolean;
  isNativeMedia: boolean;
  hasMediaAccess: boolean;
  onOpenMediaAccessSettings: () => void;
  onPlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  showSetDefaultHome?: boolean;
  onRequestDefaultLauncher?: () => void;
}

export function TopBanner({
  today,
  time,
  dateLabel,
  greeting,
  weather,
  weatherLoading,
  tempUnit,
  use24Hour,
  onRefreshWeather,
  calendarDesign,
  hasConnectedCalendars,
  connectedCalendarCount,
  calendarEvents,
  calendarLoading,
  onOpenCalendarModal,
  onOpenCalendarSettings,
  track,
  isPlaying,
  isMuted,
  isNativeMedia,
  hasMediaAccess,
  onOpenMediaAccessSettings,
  onPlayPause,
  onPrevious,
  onNext,
  onToggleMute,
  onOpenSettings,
  showSetDefaultHome = false,
  onRequestDefaultLauncher,
}: TopBannerProps) {
  return (
    <TvFocusGuide style={styles.wrapper}>
      <View style={styles.banner}>
        <View style={styles.leftCol}>
          <DateTimeWidget time={time} dateLabel={dateLabel} greeting={greeting} />

          <View style={styles.utilityRow}>
            <FocusableCard
              onPress={onOpenSettings}
              focusScale={1.05}
              style={styles.utilityBtn}
              focusedStyle={styles.utilityBtnFocused}
              accessibilityLabel="Open launcher settings"
              testID="banner-settings-btn"
            >
              {({ focused }) => (
                <View style={styles.utilityInner}>
                  <Ionicons
                    name="settings-outline"
                    size={13}
                    color={focused ? COLORS.textPrimary : COLORS.textSecondary}
                  />
                  <Text style={styles.utilityText}>Settings</Text>
                </View>
              )}
            </FocusableCard>

            {showSetDefaultHome && onRequestDefaultLauncher ? (
              <FocusableCard
                onPress={onRequestDefaultLauncher}
                focusScale={1.05}
                style={styles.defaultHomeBtn}
                focusedStyle={styles.utilityBtnFocused}
                accessibilityLabel="Set Clean Launcher as default home screen"
                testID="banner-set-default-btn"
              >
                {({ focused }) => (
                  <View style={styles.utilityInner}>
                    <Ionicons
                      name="home-outline"
                      size={12}
                      color={focused ? COLORS.textPrimary : COLORS.accentBlue}
                    />
                    <Text style={styles.defaultHomeText}>Set Default</Text>
                  </View>
                )}
              </FocusableCard>
            ) : null}
          </View>
        </View>

        <View style={styles.centerCol}>
          <WeatherWidget
            weather={weather}
            tempUnit={tempUnit}
            loading={weatherLoading}
            onRefresh={onRefreshWeather}
          />

          <MediaControlsWidget
            track={track}
            isPlaying={isPlaying}
            isMuted={isMuted}
            isNativeMode={isNativeMedia}
            hasMediaAccess={hasMediaAccess}
            onOpenMediaAccessSettings={onOpenMediaAccessSettings}
            onPlayPause={onPlayPause}
            onPrevious={onPrevious}
            onNext={onNext}
            onToggleMute={onToggleMute}
          />
        </View>

        <View style={styles.rightCol}>
          <CalendarWidget
            today={today}
            use24Hour={use24Hour}
            design={calendarDesign}
            hasConnectedCalendars={hasConnectedCalendars}
            events={calendarEvents}
            loading={calendarLoading}
            onOpenEventDetails={onOpenCalendarModal}
            onOpenCalendarSettings={onOpenCalendarSettings}
          />

          <FocusableCard
            onPress={onOpenCalendarSettings}
            focusScale={1.03}
            style={styles.calendarSettingsBtn}
            focusedStyle={styles.utilityBtnFocused}
            accessibilityLabel="Open calendar settings"
            testID="banner-calendar-settings-btn"
          >
            {({ focused }) => (
              <View style={styles.utilityInner}>
                <Ionicons
                  name="calendar-outline"
                  size={11}
                  color={focused ? COLORS.textPrimary : COLORS.accentBlue}
                />
                <Text style={styles.calendarSettingsText}>Calendar Settings</Text>
                {connectedCalendarCount > 0 ? (
                  <View style={styles.calCountPill}>
                    <Text style={styles.calCountText}>{connectedCalendarCount}</Text>
                  </View>
                ) : null}
              </View>
            )}
          </FocusableCard>
        </View>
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
    alignItems: 'flex-start',
    flexWrap: 'nowrap',
    gap: 16,
  },
  leftCol: {
    height: 170,
    justifyContent: 'space-between',
  },
  centerCol: {
    flex: 1,
    height: 170,
    minWidth: 270,
    maxWidth: 420,
    justifyContent: 'space-between',
    gap: 8,
  },
  rightCol: {
    height: 170,
    justifyContent: 'space-between',
    gap: 6,
    flexShrink: 0,
    marginLeft: 'auto',
  },
  calendarSettingsBtn: {
    height: 22,
    width: 244,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.bannerGlass,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarSettingsText: {
    color: COLORS.textSecondary,
    fontSize: 10.5,
    fontWeight: '600',
  },
  calCountPill: {
    paddingHorizontal: 5,
    paddingVertical: 0,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(56, 189, 248, 0.22)',
  },
  calCountText: {
    color: COLORS.accentBlue,
    fontSize: 9,
    fontWeight: '700',
  },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  utilityBtn: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.bannerGlass,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultHomeBtn: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderColor: 'rgba(56, 189, 248, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilityBtnFocused: {
    backgroundColor: COLORS.glassStrong,
  },
  utilityInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  utilityText: {
    color: COLORS.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  defaultHomeText: {
    color: COLORS.textPrimary,
    fontSize: 11.5,
    fontWeight: '600',
  },
});
