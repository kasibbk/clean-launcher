import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_FAVORITE_PACKAGES, DEFAULT_SETTINGS } from '../data/fallbackData';
import {
  AppItem,
  CalendarConfig,
  CalendarDesign,
  CalendarEvent,
  CalendarProviderType,
  CalendarSource,
  LauncherSettings,
  WeatherData,
} from '../types/launcher';

const VALID_DESIGNS: CalendarDesign[] = ['full', 'horizontal', 'next-event', 'agenda'];
const VALID_PROVIDERS: CalendarProviderType[] = ['ics', 'google-api', 'demo'];

export function migrateCalendarConfig(rawCalendar: any): CalendarConfig {
  if (!rawCalendar || typeof rawCalendar !== 'object') {
    return DEFAULT_SETTINGS.calendar;
  }

  const design: CalendarDesign = VALID_DESIGNS.includes(rawCalendar.design)
    ? rawCalendar.design
    : 'full';

  if (Array.isArray(rawCalendar.calendars)) {
    const calendars: CalendarSource[] = rawCalendar.calendars
      .filter(
        (item: any) =>
          item &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          VALID_PROVIDERS.includes(item.sourceType)
      )
      .map((item: any) => ({
        id: item.id,
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Calendar',
        sourceType: item.sourceType as CalendarProviderType,
        enabled: item.enabled !== false,
        color: typeof item.color === 'string' && item.color ? item.color : '#38BDF8',
        icsUrl: typeof item.icsUrl === 'string' ? item.icsUrl : undefined,
        googleCalendarId:
          typeof item.googleCalendarId === 'string' ? item.googleCalendarId : undefined,
        googleApiKey: typeof item.googleApiKey === 'string' ? item.googleApiKey : undefined,
        googleAccessToken:
          typeof item.googleAccessToken === 'string' ? item.googleAccessToken : undefined,
      }));
    return { design, calendars };
  }

  // Legacy single-calendar migration
  const legacyType = rawCalendar.sourceType;
  if (VALID_PROVIDERS.includes(legacyType)) {
    const migrated: CalendarSource = {
      id: 'cal-migrated-1',
      name: legacyType === 'demo' ? 'Demo Calendar' : 'Google Calendar',
      sourceType: legacyType as CalendarProviderType,
      enabled: true,
      color: '#38BDF8',
      icsUrl: typeof rawCalendar.icsUrl === 'string' ? rawCalendar.icsUrl : undefined,
      googleCalendarId:
        typeof rawCalendar.googleCalendarId === 'string'
          ? rawCalendar.googleCalendarId
          : 'primary',
      googleApiKey:
        typeof rawCalendar.googleApiKey === 'string' ? rawCalendar.googleApiKey : undefined,
      googleAccessToken:
        typeof rawCalendar.googleAccessToken === 'string'
          ? rawCalendar.googleAccessToken
          : undefined,
    };
    return { design, calendars: [migrated] };
  }

  return { design, calendars: [] };
}

const KEYS = {
  favorites: '@clean_launcher/favorites',
  settings: '@clean_launcher/settings',
  weatherCache: '@clean_launcher/weather_cache',
  calendarEvents: '@clean_launcher/calendar_events',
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
      calendar: migrateCalendarConfig(parsed.calendar),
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

export async function loadCachedCalendarEvents(): Promise<CalendarEvent[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.calendarEvents);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CalendarEvent[]) : [];
  } catch {
    return [];
  }
}

export async function saveCachedCalendarEvents(events: CalendarEvent[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.calendarEvents, JSON.stringify(events));
  } catch {
    // Non-fatal persistence failure
  }
}
