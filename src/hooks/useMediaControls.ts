import { useCallback, useEffect, useState } from 'react';
import { DEMO_MEDIA_QUEUE } from '../data/fallbackData';
import {
  adjustVolume as nativeAdjustVolume,
  getVolumeState as nativeGetVolumeState,
  isNativeLauncherAvailable,
  sendMediaKey,
} from '../services/nativeLauncher';

export function useMediaControls() {
  const isNativeMode = isNativeLauncherAvailable();
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [volume, setVolume] = useState(11);
  const [maxVolume, setMaxVolume] = useState(15);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!isNativeMode) return;
    nativeGetVolumeState().then((state) => {
      if (state) {
        setVolume(state.volume);
        setMaxVolume(state.maxVolume);
        setIsMuted(state.isMuted);
      }
    });
  }, [isNativeMode]);

  const currentTrack = DEMO_MEDIA_QUEUE[trackIndex % DEMO_MEDIA_QUEUE.length];

  const playPause = useCallback(async () => {
    setIsPlaying((prev) => !prev);
    if (isNativeMode) {
      await sendMediaKey('PLAY_PAUSE');
    }
  }, [isNativeMode]);

  const next = useCallback(async () => {
    setTrackIndex((prev) => (prev + 1) % DEMO_MEDIA_QUEUE.length);
    setIsPlaying(true);
    if (isNativeMode) {
      await sendMediaKey('NEXT');
    }
  }, [isNativeMode]);

  const previous = useCallback(async () => {
    setTrackIndex(
      (prev) => (prev - 1 + DEMO_MEDIA_QUEUE.length) % DEMO_MEDIA_QUEUE.length
    );
    setIsPlaying(true);
    if (isNativeMode) {
      await sendMediaKey('PREVIOUS');
    }
  }, [isNativeMode]);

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
  }, [isNativeMode]);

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
    playPause,
    next,
    previous,
    volumeUp,
    volumeDown,
    toggleMute,
  };
}
