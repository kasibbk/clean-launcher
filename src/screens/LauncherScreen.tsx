import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { AmbientBackground } from '../components/AmbientBackground';
import { AppActionModal } from '../components/AppActionModal';
import { AppRibbon } from '../components/AppRibbon/AppRibbon';
import { SettingsModal } from '../components/SettingsModal';
import { StatusToast } from '../components/StatusToast';
import { TopBanner } from '../components/TopBanner/TopBanner';
import { DEFAULT_SETTINGS } from '../data/fallbackData';
import { useClock } from '../hooks/useClock';
import { useInstalledApps } from '../hooks/useInstalledApps';
import { useMediaControls } from '../hooks/useMediaControls';
import { useWeather } from '../hooks/useWeather';
import { useWebSpatialNav } from '../hooks/useWebSpatialNav';
import { openAppSettings, openSystemSettings } from '../services/nativeLauncher';
import { loadSettings, saveSettings } from '../services/storageService';
import { COLORS, SPACING } from '../theme/tokens';
import { AppItem, LauncherSettings } from '../types/launcher';

export function LauncherScreen() {
  const [settings, setSettings] = useState<LauncherSettings>(DEFAULT_SETTINGS);
  const [focusedApp, setFocusedApp] = useState<AppItem | null>(null);
  const [actionApp, setActionApp] = useState<AppItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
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
  const media = useMediaControls();
  const apps = useInstalledApps();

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

  useWebSpatialNav(!actionApp && !settingsOpen, handleQuickActionByPackage);

  const favIndex = actionApp
    ? apps.favoritePackages.indexOf(actionApp.packageName)
    : -1;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      <AmbientBackground
        dayPeriod={clock.dayPeriod}
        accentColor={focusedApp?.accentColor}
      />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <TopBanner
            time={clock.time}
            dateLabel={clock.dateLabel}
            greeting={clock.greeting}
            weather={weather}
            weatherLoading={weatherLoading}
            tempUnit={settings.tempUnit}
            onRefreshWeather={handleRefreshWeather}
            track={media.currentTrack}
            isPlaying={media.isPlaying}
            volume={media.volume}
            maxVolume={media.maxVolume}
            isMuted={media.isMuted}
            isNativeMedia={media.isNativeMode}
            onPlayPause={media.playPause}
            onPrevious={media.previous}
            onNext={media.next}
            onVolumeDown={media.volumeDown}
            onVolumeUp={media.volumeUp}
            onToggleMute={media.toggleMute}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <AppRibbon
            title="Favorites"
            apps={apps.favoriteApps}
            variant="favorite"
            isFavorite={apps.isFavorite}
            onPressApp={handleLaunchApp}
            onLongPressApp={setActionApp}
            onFocusApp={setFocusedApp}
            preferredFirstFocus
            hint={Platform.OS === 'web' ? 'Press F for options' : 'Long-press OK to arrange'}
            emptyMessage="Long-press any app below to pin it to Favorites."
          />

          <AppRibbon
            title="Installed Apps"
            apps={apps.filteredInstalledApps}
            variant="installed"
            isFavorite={apps.isFavorite}
            onPressApp={handleLaunchApp}
            onLongPressApp={setActionApp}
            onFocusApp={setFocusedApp}
            activeCategory={apps.activeCategory}
            onSelectCategory={apps.setActiveCategory}
            emptyMessage="No apps found in this category."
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
        </ScrollView>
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
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onRefreshApps={() => {
          apps.refreshApps();
          showToast('Refreshing apps...');
        }}
        onOpenSystemSettings={openSystemSettings}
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 36,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 22,
    paddingHorizontal: SPACING.screenX,
  },
  footerText: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
});
