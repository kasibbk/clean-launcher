import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_FAVORITE_PACKAGES, DEFAULT_SETTINGS } from '../data/fallbackData';
import { AppItem, LauncherSettings, WeatherData } from '../types/launcher';

const KEYS = {
  favorites: '@clean_launcher/favorites',
  settings: '@clean_launcher/settings',
  weatherCache: '@clean_launcher/weather_cache',
} as const;

export function toggleFavorite(favorites: string[], packageName: string): string[] {
  if (favorites.includes(packageName)) {
    return favorites.filter((pkg) => pkg !== packageName);
  }
  return [...favorites, packageName];
}

export function moveFavorite(
  favorites: string[],
  packageName: string,
  direction: 'left' | 'right'
): string[] {
  const index = favorites.indexOf(packageName);
  if (index === -1) return favorites;

  const targetIndex = direction === 'left' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= favorites.length) {
    return favorites;
  }

  const next = [...favorites];
  const [item] = next.splice(index, 1);
  next.splice(targetIndex, 0, item);
  return next;
}

export function reconcileFavorites(
  storedFavorites: string[] | null,
  installedApps: AppItem[]
): string[] {
  const installedSet = new Set(installedApps.map((app) => app.packageName));

  // Only seed default favorites on first run when nothing has been saved yet.
  if (storedFavorites === null) {
    const matchingDefaults = DEFAULT_FAVORITE_PACKAGES.filter((pkg) => installedSet.has(pkg));
    if (matchingDefaults.length > 0) {
      return matchingDefaults;
    }
    return installedApps.slice(0, 6).map((app) => app.packageName);
  }

  return storedFavorites.filter((pkg) => installedSet.has(pkg));
}

export async function loadFavorites(): Promise<string[] | null> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.favorites);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : null;
  } catch {
    return null;
  }
}

export async function saveFavorites(favorites: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.favorites, JSON.stringify(favorites));
  } catch {
    // Non-fatal persistence failure
  }
}

export async function loadSettings(): Promise<LauncherSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: LauncherSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Non-fatal persistence failure
  }
}

export async function loadCachedWeather(): Promise<WeatherData | null> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.weatherCache);
    if (!raw) return null;
    return JSON.parse(raw) as WeatherData;
  } catch {
    return null;
  }
}

export async function saveCachedWeather(weather: WeatherData): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.weatherCache, JSON.stringify(weather));
  } catch {
    // Non-fatal persistence failure
  }
}
