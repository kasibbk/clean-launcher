export type AppCategory = 'all' | 'video' | 'music' | 'game' | 'apps';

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
}

export type DayPeriod = 'morning' | 'afternoon' | 'evening' | 'night';
