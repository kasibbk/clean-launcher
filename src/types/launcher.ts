export type AppCategory = 'all' | 'video' | 'music' | 'game' | 'apps';
export type ActiveRibbon = 'favorites' | 'installed';
export type CalendarDesign = 'full' | 'horizontal' | 'next-event' | 'agenda';
export type CalendarProviderType = 'ics' | 'google-api' | 'demo';
export type CalendarSourceType = 'none' | CalendarProviderType;

export interface CalendarSource {
  id: string;
  name: string;
  sourceType: CalendarProviderType;
  enabled: boolean;
  color: string;
  icsUrl?: string;
  googleCalendarId?: string;
  googleApiKey?: string;
  googleAccessToken?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startIso: string;
  endIso: string;
  allDay: boolean;
  location?: string;
  description?: string;
  color?: string;
  calendarName?: string;
  sourceId?: string;
}

export interface CalendarConfig {
  design: CalendarDesign;
  calendars: CalendarSource[];
}

export interface WallpaperPreset {
  id: string;
  label: string;
  uri: string | null;
  previewColor: string;
}

export interface AppItem {
  packageName: string;
  name: string;
  category: Exclude<AppCategory, 'all'>;
  isTvApp: boolean;
  icon?: string;
  banner?: string;
  accentColor: string;
  fallbackIcon?: string;
}

export interface WeatherData {
  city: string;
  temperatureC: number;
  feelsLikeC: number;
  highC: number;
  lowC: number;
  humidity: number;
  windKmh: number;
  weatherCode: number;
  condition: string;
  iconName: string;
  isDay: boolean;
  updatedAt: string;
  isFallback?: boolean;
}

export interface CityResult {
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export interface MediaTrack {
  id: string;
  title: string;
  artist: string;
  sourceApp: string;
  accentColor: string;
  durationSec: number;
  artwork?: string;
  packageName?: string;
}

export interface NowPlayingState {
  hasPermission: boolean;
  hasActiveSession: boolean;
  title: string | null;
  artist: string | null;
  album: string | null;
  sourceApp: string | null;
  packageName: string | null;
  isPlaying: boolean;
  artwork: string | null;
}

export interface VolumeState {
  volume: number;
  maxVolume: number;
  isMuted: boolean;
}

export interface LauncherSettings {
  city: string;
  latitude: number;
  longitude: number;
  tempUnit: 'C' | 'F';
  use24Hour: boolean;
  showSeconds: boolean;
  backgroundImageUri: string | null;
  calendar: CalendarConfig;
}

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';
