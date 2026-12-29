import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import { ACCENT_PALETTE, FALLBACK_APPS } from '../data/fallbackData';
import { AppItem, NowPlayingState, VolumeState } from '../types/launcher';

type MediaKeyAction = 'PLAY_PAUSE' | 'NEXT' | 'PREVIOUS' | 'STOP';
type VolumeDirection = 'UP' | 'DOWN' | 'MUTE';

interface NativeAppRecord {
  packageName: string;
  name: string;
  category?: string;
  isTvApp?: boolean;
  icon?: string;
  banner?: string;
}

interface TvLauncherNativeModule {
  getInstalledApps(): Promise<NativeAppRecord[]>;
  launchApp(packageName: string): Promise<boolean>;
  openAppSettings(packageName: string): void;
  openSystemSettings(): void;
  isDefaultLauncher(): Promise<boolean>;
  requestDefaultLauncher(): Promise<string>;
  pickBackgroundImage(): Promise<string | null>;
  hasMediaListenerAccess(): Promise<boolean>;
  openNotificationListenerSettings(): Promise<boolean>;
  getNowPlaying(): Promise<NowPlayingState>;
  startMediaSessionTracking(): void;
  stopMediaSessionTracking(): void;
  sendMediaKey(action: MediaKeyAction): Promise<boolean>;
  adjustVolume(direction: VolumeDirection): Promise<VolumeState>;
  getVolumeState(): Promise<VolumeState>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
}

const nativeModule = NativeModules.TvLauncher as TvLauncherNativeModule | undefined;

export function isNativeLauncherAvailable(): boolean {
  return Platform.OS === 'android' && Boolean(nativeModule?.getInstalledApps);
}

function getDeterministicAccent(packageName: string): string {
  let hash = 0;
  for (let i = 0; i < packageName.length; i += 1) {
    hash = (hash * 31 + packageName.charCodeAt(i)) >>> 0;
  }
  return ACCENT_PALETTE[hash % ACCENT_PALETTE.length];
}

function normalizeCategory(value?: string): AppItem['category'] {
  if (value === 'video' || value === 'music' || value === 'game' || value === 'apps') {
    return value;
  }
  return 'apps';
}

export async function getInstalledApps(): Promise<AppItem[]> {
  if (!isNativeLauncherAvailable() || !nativeModule) {
    return FALLBACK_APPS;
  }

  try {
    const records = await nativeModule.getInstalledApps();
    if (!Array.isArray(records) || records.length === 0) {
      return FALLBACK_APPS;
    }

    return records.map((record) => ({
      packageName: record.packageName,
      name: record.name || record.packageName,
      category: normalizeCategory(record.category),
      isTvApp: Boolean(record.isTvApp),
      icon: record.icon,
      banner: record.banner,
      accentColor: getDeterministicAccent(record.packageName),
      fallbackIcon:
        record.category === 'video'
          ? 'play-circle'
          : record.category === 'music'
          ? 'musical-notes'
          : record.category === 'game'
          ? 'game-controller'
          : 'apps',
    }));
  } catch {
    return FALLBACK_APPS;
  }
}

export async function launchApp(packageName: string): Promise<boolean> {
  if (!isNativeLauncherAvailable() || !nativeModule) {
    return false;
  }
  try {
    return await nativeModule.launchApp(packageName);
  } catch {
    return false;
  }
}

export function openAppSettings(packageName: string): void {
  if (isNativeLauncherAvailable() && nativeModule) {
    nativeModule.openAppSettings(packageName);
  }
}

export function openSystemSettings(): void {
  if (isNativeLauncherAvailable() && nativeModule) {
    nativeModule.openSystemSettings();
  }
}

export async function isDefaultLauncher(): Promise<boolean> {
  if (!isNativeLauncherAvailable() || !nativeModule?.isDefaultLauncher) {
    return false;
  }
  try {
    return await nativeModule.isDefaultLauncher();
  } catch {
    return false;
  }
}

export async function requestDefaultLauncher(): Promise<string | null> {
  if (!isNativeLauncherAvailable() || !nativeModule?.requestDefaultLauncher) {
    return null;
  }
  try {
    return await nativeModule.requestDefaultLauncher();
  } catch {
    return null;
  }
}

export async function pickBackgroundImage(): Promise<string | null> {
  if (isNativeLauncherAvailable() && nativeModule?.pickBackgroundImage) {
    try {
      return await nativeModule.pickBackgroundImage();
    } catch {
      return null;
    }
  }

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          resolve(typeof reader.result === 'string' ? reader.result : null);
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      };
      input.oncancel = () => resolve(null);
      input.click();
    });
  }

  return null;
}

export async function sendMediaKey(action: MediaKeyAction): Promise<boolean> {
  if (!isNativeLauncherAvailable() || !nativeModule) {
    return false;
  }
  try {
    return await nativeModule.sendMediaKey(action);
  } catch {
    return false;
  }
}

export async function hasMediaListenerAccess(): Promise<boolean> {
  if (!isNativeLauncherAvailable() || !nativeModule?.hasMediaListenerAccess) {
    return false;
  }
  try {
    return await nativeModule.hasMediaListenerAccess();
  } catch {
    return false;
  }
}

export async function openNotificationListenerSettings(): Promise<boolean> {
  if (!isNativeLauncherAvailable() || !nativeModule?.openNotificationListenerSettings) {
    return false;
  }
  try {
    return await nativeModule.openNotificationListenerSettings();
  } catch {
    return false;
  }
}

export async function getNowPlaying(): Promise<NowPlayingState | null> {
  if (!isNativeLauncherAvailable() || !nativeModule?.getNowPlaying) {
    return null;
  }
  try {
    return await nativeModule.getNowPlaying();
  } catch {
    return null;
  }
}

export function startMediaSessionTracking(): void {
  if (isNativeLauncherAvailable() && nativeModule?.startMediaSessionTracking) {
    nativeModule.startMediaSessionTracking();
  }
}

export function stopMediaSessionTracking(): void {
  if (isNativeLauncherAvailable() && nativeModule?.stopMediaSessionTracking) {
    nativeModule.stopMediaSessionTracking();
  }
}

export function subscribeMediaSession(
  listener: (state: NowPlayingState) => void
): () => void {
  if (!isNativeLauncherAvailable() || !nativeModule) {
    return () => {};
  }
  const emitter = new NativeEventEmitter(nativeModule as any);
  const sub = emitter.addListener('mediaSessionChanged', (data) => {
    listener(data as NowPlayingState);
  });
  return () => sub.remove();
}

export async function adjustVolume(direction: VolumeDirection): Promise<VolumeState | null> {
  if (!isNativeLauncherAvailable() || !nativeModule) {
    return null;
  }
  try {
    return await nativeModule.adjustVolume(direction);
  } catch {
    return null;
  }
}

export async function getVolumeState(): Promise<VolumeState | null> {
  if (!isNativeLauncherAvailable() || !nativeModule) {
    return null;
  }
  try {
    return await nativeModule.getVolumeState();
  } catch {
    return null;
  }
}
