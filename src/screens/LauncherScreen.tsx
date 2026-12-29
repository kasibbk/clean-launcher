import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { AmbientBackground } from '../components/AmbientBackground';
import { AppActionModal } from '../components/AppActionModal';
import { AppRibbon } from '../components/AppRibbon/AppRibbon';
import { CalendarEventsModal } from '../components/CalendarEventsModal';
import { CalendarSettingsModal } from '../components/CalendarSettingsModal';
import { SettingsModal } from '../components/SettingsModal';
import { StatusToast } from '../components/StatusToast';
import { TopBanner } from '../components/TopBanner/TopBanner';
import { DEFAULT_SETTINGS } from '../data/fallbackData';
import { useCalendarEvents } from '../hooks/useCalendarEvents';
import { useClock } from '../hooks/useClock';
import { useInstalledApps } from '../hooks/useInstalledApps';
import { useMediaControls } from '../hooks/useMediaControls';
import { useWeather } from '../hooks/useWeather';
import { useWebSpatialNav } from '../hooks/useWebSpatialNav';
import {
  isDefaultLauncher,
  openAppSettings,
  openSystemSettings,
  pickBackgroundImage,
  requestDefaultLauncher,
} from '../services/nativeLauncher';
import { loadSettings, saveSettings } from '../services/storageService';
import { COLORS, SPACING } from '../theme/tokens';
import { ActiveRibbon, AppItem, CalendarConfig, LauncherSettings } from '../types/launcher';

export function LauncherScreen() {
  const [settings, setSettings] = useState<LauncherSettings>(DEFAULT_SETTINGS);
  const [focusedApp, setFocusedApp] = useState<AppItem | null>(null);
  const [actionApp, setActionApp] = useState<AppItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [calendarSettingsOpen, setCalendarSettingsOpen] = useState(false);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | null>(null);
  const [activeRibbon, setActiveRibbon] = useState<ActiveRibbon>('favorites');
  const [isDefaultHome, setIsDefaultHome] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadSettings().then(setSettings);
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<LauncherSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        saveSettings(next);
        return next;
      });
      showToast('Settings updated');
    },
    [showToast]
  );

  const clock = useClock(settings.use24Hour, settings.showSeconds);
  const { weather, loading: weatherLoading, refresh: refreshWeather } = useWeather(settings);
  const calendarState = useCalendarEvents(settings.calendar.calendars);
  const media = useMediaControls();
  const apps = useInstalledApps();
  const connectedCalendarCount = settings.calendar.calendars.filter((c) => c.enabled).length;
  const hasConnectedCalendars = connectedCalendarCount > 0;

  const updateCalendarConfig = useCallback(
    (nextCalendar: CalendarConfig) => {
      updateSettings({ calendar: nextCalendar });
    },
    [updateSettings]
  );

  const checkDefaultHome = useCallback(async () => {
    if (!apps.isNative) return;
    const isDefault = await isDefaultLauncher();
    setIsDefaultHome(isDefault);
  }, [apps.isNative]);

  useEffect(() => {
    if (!apps.isNative) return;
    checkDefaultHome();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        checkDefaultHome();
      }
    });
    return () => sub.remove();
  }, [apps.isNative, checkDefaultHome]);

  const handleRequestDefaultLauncher = useCallback(async () => {
    if (!apps.isNative) {
      showToast('Available on Android TV');
      return;
    }
    const result = await requestDefaultLauncher();
    if (result === 'already_default') {
      setIsDefaultHome(true);
      showToast('Already set as default Home screen');
    } else if (result) {
      showToast('Choose Clean Launcher as your Home app');
    } else {
      showToast('Could not open Home screen chooser');
    }
  }, [apps.isNative, showToast]);

  const handlePickBackgroundImage = useCallback(async () => {
    const uri = await pickBackgroundImage();
    if (uri) {
      updateSettings({ backgroundImageUri: uri });
      showToast('Background wallpaper updated');
    }
  }, [showToast, updateSettings]);

  const handleRefreshWeather = useCallback(async () => {
    const fresh = await refreshWeather();
    showToast(
      fresh.isFallback
        ? 'Showing cached weather (offline)'
        : `Weather updated for ${fresh.city}`
    );
  }, [refreshWeather, showToast]);

  const handleLaunchApp = useCallback(
    async (app: AppItem) => {
      const launched = await apps.launchApp(app);
      showToast(
        launched ? `Launching ${app.name}...` : `Preview: ${app.name}`
      );
    },
    [apps, showToast]
  );

  const handleToggleFavorite = useCallback(
    (app: AppItem) => {
      const wasFav = apps.isFavorite(app.packageName);
      apps.toggleFavorite(app.packageName);
      showToast(
        wasFav
          ? `Removed ${app.name} from Favorites`
          : `Pinned ${app.name} to Favorites`
      );
    },
    [apps, showToast]
  );

  const handleQuickActionByPackage = useCallback(
    (pkg: string) => {
      const match = apps.installedApps.find((item) => item.packageName === pkg);
      if (match) {
        setActionApp(match);
      }
    },
    [apps.installedApps]
  );

  useWebSpatialNav(
    !actionApp && !settingsOpen && !calendarModalOpen && !calendarSettingsOpen,
    handleQuickActionByPackage
  );

  const favIndex = actionApp
    ? apps.favoritePackages.indexOf(actionApp.packageName)
    : -1;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <AmbientBackground
        dayPeriod={clock.dayPeriod}
        accentColor={focusedApp?.accentColor}
        backgroundImageUri={settings.backgroundImageUri}
      />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.viewport}>
          <TopBanner
            today={clock.now}
            time={clock.time}
            dateLabel={clock.dateLabel}
            greeting={clock.greeting}
            weather={weather}
            weatherLoading={weatherLoading}
            tempUnit={settings.tempUnit}
            use24Hour={settings.use24Hour}
            onRefreshWeather={handleRefreshWeather}
            calendarDesign={settings.calendar.design}
            hasConnectedCalendars={hasConnectedCalendars}
            connectedCalendarCount={connectedCalendarCount}
            calendarEvents={calendarState.events}
            calendarLoading={calendarState.loading}
            onOpenCalendarModal={(selectedDate) => {
              setSelectedCalendarDate(selectedDate ?? null);
              setCalendarModalOpen(true);
            }}
            onOpenCalendarSettings={() => setCalendarSettingsOpen(true)}
            track={media.currentTrack}
            isPlaying={media.isPlaying}
            isMuted={media.isMuted}
            isNativeMedia={media.isNativeMode}
            hasMediaAccess={media.hasMediaAccess}
            onOpenMediaAccessSettings={media.openMediaAccessSettings}
            onPlayPause={media.playPause}
            onPrevious={media.previous}
            onNext={media.next}
            onToggleMute={media.toggleMute}
            onOpenSettings={() => setSettingsOpen(true)}
            showSetDefaultHome={apps.isNative && !isDefaultHome}
            onRequestDefaultLauncher={handleRequestDefaultLauncher}
          />

          <View style={styles.wallpaperStage} />

          <View style={styles.bottomDock}>
            <AppRibbon
              activeRibbon={activeRibbon}
              onSelectRibbon={setActiveRibbon}
              favoriteApps={apps.favoriteApps}
              installedApps={apps.filteredInstalledApps}
              totalInstalledCount={apps.installedApps.length}
              isFavorite={apps.isFavorite}
              onPressApp={handleLaunchApp}
              onLongPressApp={setActionApp}
              onFocusApp={setFocusedApp}
              activeCategory={apps.activeCategory}
              onSelectCategory={apps.setActiveCategory}
            />

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {apps.isNative ? 'Android TV Launcher' : 'Preview Mode · Demo Apps'}
              </Text>
              <Text style={styles.footerText}>
                {Platform.OS === 'web'
                  ? 'Arrow keys to navigate · Enter to launch · F for app menu'
                  : 'D-Pad to navigate · OK to launch · Hold OK for app menu'}
              </Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <AppActionModal
        app={actionApp}
        isFavorited={actionApp ? apps.isFavorite(actionApp.packageName) : false}
        canMoveLeft={favIndex > 0}
        canMoveRight={favIndex !== -1 && favIndex < apps.favoritePackages.length - 1}
        isNative={apps.isNative}
        onClose={() => setActionApp(null)}
        onLaunch={handleLaunchApp}
        onToggleFavorite={handleToggleFavorite}
        onMoveLeft={(app) => apps.moveFavorite(app.packageName, 'left')}
        onMoveRight={(app) => apps.moveFavorite(app.packageName, 'right')}
        onOpenAppInfo={(app) => openAppSettings(app.packageName)}
      />

      <SettingsModal
        visible={settingsOpen}
        settings={settings}
        isNative={apps.isNative}
        isDefaultHome={isDefaultHome}
        hasMediaAccess={media.hasMediaAccess}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onRefreshApps={() => {
          apps.refreshApps();
          showToast('Refreshing apps...');
        }}
        onOpenSystemSettings={openSystemSettings}
        onOpenMediaAccessSettings={media.openMediaAccessSettings}
        onRequestDefaultLauncher={handleRequestDefaultLauncher}
        onPickBackgroundImage={handlePickBackgroundImage}
      />

      <CalendarSettingsModal
        visible={calendarSettingsOpen}
        calendarConfig={settings.calendar}
        eventsCount={calendarState.events.length}
        loading={calendarState.loading}
        error={calendarState.error}
        errorsById={calendarState.errorsById}
        lastSyncedAt={calendarState.lastSyncedAt}
        onClose={() => setCalendarSettingsOpen(false)}
        onUpdateCalendarConfig={updateCalendarConfig}
        onSyncNow={() => {
          calendarState.refresh();
          showToast('Syncing calendars...');
        }}
      />

      <CalendarEventsModal
        visible={calendarModalOpen}
        selectedDate={selectedCalendarDate}
        today={clock.now}
        use24Hour={settings.use24Hour}
        events={calendarState.events}
        hasConnectedCalendars={hasConnectedCalendars}
        loading={calendarState.loading}
        error={calendarState.error}
        onClose={() => setCalendarModalOpen(false)}
        onClearSelectedDate={() => setSelectedCalendarDate(null)}
        onRefresh={() => {
          calendarState.refresh();
          showToast('Syncing calendars...');
        }}
        onOpenSettings={() => setCalendarSettingsOpen(true)}
      />

      <StatusToast message={toast} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  safeArea: {
    flex: 1,
  },
  viewport: {
    flex: 1,
    justifyContent: 'space-between',
  },
  wallpaperStage: {
    flex: 1,
  },
  bottomDock: {
    paddingBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 0,
    paddingHorizontal: SPACING.screenX,
  },
  footerText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    opacity: 0.68,
  },
});
