import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { DEMO_MEDIA_QUEUE } from '../data/fallbackData';
import {
  adjustVolume as nativeAdjustVolume,
  getNowPlaying,
  getVolumeState as nativeGetVolumeState,
  isNativeLauncherAvailable,
  openNotificationListenerSettings,
  sendMediaKey,
  startMediaSessionTracking,
  stopMediaSessionTracking,
  subscribeMediaSession,
} from '../services/nativeLauncher';
import { MediaTrack, NowPlayingState } from '../types/launcher';
import { COLORS } from '../theme/tokens';

function mapSnapshotToTrack(snapshot: NowPlayingState): MediaTrack | null {
  if (!snapshot.hasPermission || !snapshot.hasActiveSession) return null;
  if (!snapshot.title && !snapshot.sourceApp) return null;
  return {
    id: `${snapshot.packageName ?? 'media'}:${snapshot.title ?? 'session'}`,
    title: snapshot.title || snapshot.sourceApp || 'Playing Media',
    artist: snapshot.artist || snapshot.album || snapshot.sourceApp || 'Active Player',
    sourceApp: snapshot.sourceApp || 'TV Media',
    accentColor: COLORS.accentBlue,
    durationSec: 0,
    artwork: snapshot.artwork ?? undefined,
    packageName: snapshot.packageName ?? undefined,
  };
}

export function useMediaControls() {
  const isNativeMode = isNativeLauncherAvailable();
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(!isNativeMode);
  const [volume, setVolume] = useState(11);
  const [maxVolume, setMaxVolume] = useState(15);
  const [isMuted, setIsMuted] = useState(false);

  const [hasMediaAccess, setHasMediaAccess] = useState(!isNativeMode);
  const [hasActiveSession, setHasActiveSession] = useState(!isNativeMode);
  const [liveTrack, setLiveTrack] = useState<MediaTrack | null>(null);

  const applySnapshot = useCallback((snapshot: NowPlayingState | null) => {
    if (!snapshot) return;
    setHasMediaAccess(snapshot.hasPermission);
    setHasActiveSession(snapshot.hasActiveSession);
    setIsPlaying(snapshot.isPlaying);
    setLiveTrack(mapSnapshotToTrack(snapshot));
  }, []);

  useEffect(() => {
    if (!isNativeMode) return;

    nativeGetVolumeState().then((state) => {
      if (state) {
        setVolume(state.volume);
        setMaxVolume(state.maxVolume);
        setIsMuted(state.isMuted);
      }
    });

    const unsubscribe = subscribeMediaSession(applySnapshot);
    startMediaSessionTracking();
    getNowPlaying().then(applySnapshot);

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        startMediaSessionTracking();
        getNowPlaying().then(applySnapshot);
      }
    });

    return () => {
      unsubscribe();
      appStateSub.remove();
      stopMediaSessionTracking();
    };
  }, [isNativeMode, applySnapshot]);

  const currentTrack = isNativeMode
    ? liveTrack
    : DEMO_MEDIA_QUEUE[trackIndex % DEMO_MEDIA_QUEUE.length];

  const openMediaAccessSettings = useCallback(async () => {
    if (!isNativeMode) return;
    await openNotificationListenerSettings();
  }, [isNativeMode]);

  const playPause = useCallback(async () => {
    setIsPlaying((prev) => !prev);
    if (isNativeMode) {
      await sendMediaKey('PLAY_PAUSE');
      setTimeout(() => {
        getNowPlaying().then(applySnapshot);
      }, 250);
    }
  }, [isNativeMode, applySnapshot]);

  const next = useCallback(async () => {
    if (isNativeMode) {
      await sendMediaKey('NEXT');
      setTimeout(() => {
        getNowPlaying().then(applySnapshot);
      }, 350);
      return;
    }
    setTrackIndex((prev) => (prev + 1) % DEMO_MEDIA_QUEUE.length);
    setIsPlaying(true);
  }, [isNativeMode, applySnapshot]);

  const previous = useCallback(async () => {
    if (isNativeMode) {
      await sendMediaKey('PREVIOUS');
      setTimeout(() => {
        getNowPlaying().then(applySnapshot);
      }, 350);
      return;
    }
    setTrackIndex(
      (prev) => (prev - 1 + DEMO_MEDIA_QUEUE.length) % DEMO_MEDIA_QUEUE.length
    );
    setIsPlaying(true);
  }, [isNativeMode, applySnapshot]);

  const volumeUp = useCallback(async () => {
    if (isNativeMode) {
      const state = await nativeAdjustVolume('UP');
      if (state) {
        setVolume(state.volume);
        setMaxVolume(state.maxVolume);
        setIsMuted(state.isMuted);
        return;
      }
    }
    setIsMuted(false);
    setVolume((prev) => Math.min(maxVolume, prev + 1));
  }, [isNativeMode, maxVolume]);

  const volumeDown = useCallback(async () => {
    if (isNativeMode) {
      const state = await nativeAdjustVolume('DOWN');
      if (state) {
        setVolume(state.volume);
        setMaxVolume(state.maxVolume);
        setIsMuted(state.isMuted);
        return;
      }
    }
    setVolume((prev) => {
      const nextVol = Math.max(0, prev - 1);
      setIsMuted(nextVol === 0);
      return nextVol;
    });
  }, [isNativeMode, maxVolume]);

  const toggleMute = useCallback(async () => {
    if (isNativeMode) {
      const state = await nativeAdjustVolume('MUTE');
      if (state) {
        setVolume(state.volume);
        setMaxVolume(state.maxVolume);
        setIsMuted(state.isMuted);
        return;
      }
    }
    setIsMuted((prev) => !prev);
  }, [isNativeMode]);

  return {
    currentTrack,
    isPlaying,
    volume,
    maxVolume,
    isMuted,
    isNativeMode,
    hasMediaAccess,
    hasActiveSession,
    openMediaAccessSettings,
    playPause,
    next,
    previous,
    volumeUp,
    volumeDown,
    toggleMute,
  };
}
